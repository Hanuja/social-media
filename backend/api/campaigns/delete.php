<?php
// DELETE /api/campaigns/delete?id= — archive instead of hard delete when posts exist.

declare(strict_types=1);

require_once __DIR__ . '/../../middleware/auth-middleware.php';
require_once __DIR__ . '/../../middleware/validation.php';
require_once __DIR__ . '/../../models/ActivityLog.php';

$admin = auth_required();

if (!in_array($_SERVER['REQUEST_METHOD'], ['DELETE', 'POST'], true)) {
    error_response('Method not allowed', 405);
}

$id = input_int('id');
if (!$id) error_response('Validation failed', 422, ['id' => 'required']);

$stmt = db()->prepare('SELECT name FROM campaigns WHERE id = ?');
$stmt->execute([$id]);
$campaign = $stmt->fetch();
if (!$campaign) error_response('Campaign not found', 404);

$posts = (int) db()->prepare('SELECT COUNT(*) FROM social_posts WHERE campaign_id = ?')
    ->execute([$id]) ? 0 : 0;
$stmt2 = db()->prepare('SELECT COUNT(*) FROM social_posts WHERE campaign_id = ?');
$stmt2->execute([$id]);
$posts = (int) $stmt2->fetchColumn();

if ($posts > 0) {
    db()->prepare("UPDATE campaigns SET status = 'archived', updated_at = NOW() WHERE id = ?")->execute([$id]);
    ActivityLog::log((int) $admin['id'], 'campaign.archive', 'campaign', $id,
        "Archived campaign \"{$campaign['name']}\" ($posts linked posts)");
    success_response('Campaign archived (has linked posts)');
}

db()->prepare('DELETE FROM campaigns WHERE id = ?')->execute([$id]);
ActivityLog::log((int) $admin['id'], 'campaign.delete', 'campaign', $id, "Deleted campaign \"{$campaign['name']}\"");
success_response('Campaign deleted');
