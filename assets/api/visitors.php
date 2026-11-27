<?php
// api/visitors.php — cuántas personas están en el museo en este momento
// POST {"action":"ping"} registra a quien llama; cualquier petición responde {"activeUsers": n}.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$dataFile = __DIR__ . '/active_users.json';
$timeout = 35; // Segundos antes de considerar que un usuario se fue
$currentTime = time();

// Identificador anónimo del visitante (IP + navegador); sin avisos si falta algún dato
$visitorId = ($_SERVER['REMOTE_ADDR'] ?? '') . ($_SERVER['HTTP_USER_AGENT'] ?? '');
$visitorHash = md5($visitorId);

$input = json_decode(file_get_contents('php://input') ?: '', true);
$isPing = is_array($input) && ($input['action'] ?? null) === 'ping';

// Un solo archivo abierto con candado: dos visitas a la vez ya no se pisan ni dejan el JSON a medias
$fh = @fopen($dataFile, 'c+');
if ($fh === false) {
    echo json_encode(['activeUsers' => $isPing ? 1 : 0]);
    exit;
}
flock($fh, LOCK_EX);

$content = stream_get_contents($fh);
$activeUsers = json_decode($content ?: '', true);
if (!is_array($activeUsers)) {
    $activeUsers = [];
}
$before = $activeUsers;

// Registrar o actualizar el timestamp del visitante actual
if ($isPing) {
    $activeUsers[$visitorHash] = $currentTime;
}

// Limpiar usuarios que ya superaron el tiempo de inactividad
foreach ($activeUsers as $hash => $timestamp) {
    if (($currentTime - (int) $timestamp) > $timeout) {
        unset($activeUsers[$hash]);
    }
}

// Guardar solo si algo cambió
if ($activeUsers !== $before) {
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($activeUsers));
    fflush($fh);
}

flock($fh, LOCK_UN);
fclose($fh);

// Responder con el total de usuarios activos
echo json_encode([
    'activeUsers' => count($activeUsers)
]);
