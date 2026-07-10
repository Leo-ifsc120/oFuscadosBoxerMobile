<?php
header('Content-Type: application/json; charset=utf-8');

$input = json_decode(file_get_contents('php://input'), true);
if (!$input) {
    echo json_encode(['success' => false, 'error' => 'Invalid input']);
    exit;
}

$file = isset($input['file']) ? basename($input['file']) : null;
$index = isset($input['index']) ? intval($input['index']) : null;
$record = isset($input['record']) ? $input['record'] : null;

if (!$file || $index === null || $record === null) {
    echo json_encode(['success' => false, 'error' => 'Missing parameters']);
    exit;
}

$path = __DIR__ . '/../../JSON/' . $file;
if (!file_exists($path)) {
    echo json_encode(['success' => false, 'error' => 'File not found']);
    exit;
}

$json = file_get_contents($path);
$data = json_decode($json, true);
if (!is_array($data)) {
    echo json_encode(['success' => false, 'error' => 'Invalid JSON file']);
    exit;
}

// Ensure index exists
if ($index < 0 || $index >= count($data)) {
    echo json_encode(['success' => false, 'error' => 'Index out of range']);
    exit;
}

$data[$index] = $record;

if (file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)) === false) {
    echo json_encode(['success' => false, 'error' => 'Unable to write file']);
    exit;
}

echo json_encode(['success' => true]);
