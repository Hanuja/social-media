<?php
// PATCH|POST /api/campaigns/update?id= — { name?, description?, start_date?, end_date?, status?, platforms?, budget? }

declare(strict_types=1);

require_once __DIR__ . '/../../middleware/auth-middleware.php';
require_once __DIR__ . '/../../middleware/validation.php';
require_once __DIR__ . '/../../models/ActivityLog.php';

$admin = auth_required();

if (!in_array($_SERVER['REQUEST_METHOD'], ['PATCH', 'POST'], true)) {
    error_response('Method not allowed', 405);
}

$id = input_int('id');
if (!$id) error_response('Validation failed', 422, ['id' => 'required']);

$stmt = db()->prepare('SELECT * FROM campaigns WHERE id = ?');
$stmt->execute([$id]);
$campaign = $stmt->fetch();
if (!$campaign) error_response('Campaign not found', 404);

$fields = []; $args = [];

$v = input('name');
if ($v !== null) { $fields[] = 'name = ?'; $args[] = sanitize_string((string) $v, 255); }
$v = input('description');
if ($v !== null) { $fields[] = 'description = ?'; $args[] = sanitize_string((string) $v, 5000); }
$v = input('start_date');
if ($v !== null) { $fields[] = 'start_date = ?'; $args[] = $v === '' ? null : validate_date('start_date'); }
$v = input('end_date');
if ($v !== null) { $fields[] = 'end_date = ?'; $args[] = $v === '' ? null : validate_date('end_date'); }
$v = input('status');
if ($v !== null) {
    if (!in_array($v, ['draft','active','paused','completed','archived'], true)) {
        error_response('Validation failed', 422, ['status' => 'invalid']);
    }
    $fields[] = 'status = ?'; $args[] = $v;
}
$v = input('platforms');
if (is_array($v)) {
    $fields[] = 'platforms = ?::text[]';
    $args[] = '{' . implode(',', array_map(fn($p) => '"' . preg_replace('/[^a-z]/', '', strtolower((string)$p)) . '"', $v)) . '}';
}
$v = input('budget');
if ($v !== null) { $fields[] = 'budget = ?'; $args[] = $v === '' ? null : (float) $v; }

if (!$fields) error_response('Nothing to update', 422);
$args[] = $id;
db()->prepare('UPDATE campaigns SET ' . implode(', ', $fields) . ', updated_at = NOW() WHERE id = ?')->execute($args);

ActivityLog::log((int) $admin['id'], 'campaign.update', 'campaign', $id, "Updated campaign \"{$campaign['name']}\"");
success_response('Campaign updated');
