<?php

declare(strict_types=1);

require_once __DIR__ . '/../../services/EngagementInbox.php';

EngagementInbox::serve('messages', 'import');
