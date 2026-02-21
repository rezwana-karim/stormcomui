# Baseline all Prisma migrations
# This marks all existing migrations as applied without running them
# Use this when your database already has the schema but lacks migration history

Write-Host "Baselining Prisma migrations..." -ForegroundColor Cyan

$migrations = @(
    "20251201000000_init_postgresql",
    "20251205014330_add_discount_codes_and_webhooks",
    "20251210130000_add_order_guest_checkout_fields",
    "20251211183000_add_pathao_integration",
    "20251213000000_add_payment_attempt_inventory_reservation_fulfillment",
    "20251213144422_add_storefront_config_to_store",
    "20251219200234_add_sslcommerz_payment_support",
    "20260125000000_add_missing_pathao_fields",
    "20260129045952_add_facebook_integration_tables",
    "20260131195755_add_facebook_batch_job_model",
    "20260201101730_make_facebook_product_id_nullable",
    "20260202_add_courier_price_to_product",
    "20260203111109_add_pathao_integration",
    "20260203233725_add_conversion_event_table",
    "20260210_add_product_discount_columns",
    "20260210_add_shipping_status_columns",
    "20260210_readd_missing_pathao_columns",
    "20260213191300_add_draft_and_versions",
    "20260213222348_add_idempotency_key",
    "20260215120103_store_id_column_addition",
    "20260216000000_add_subscription_tables",
    "20260216001000_fix_subscription_plan_enum"
)

$totalMigrations = $migrations.Count
$currentMigration = 0

foreach ($migration in $migrations) {
    $currentMigration++
    Write-Host "[$currentMigration/$totalMigrations] Resolving migration: $migration" -ForegroundColor Yellow
    
    npx prisma migrate resolve --applied $migration --schema=prisma/schema.prisma
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to resolve migration: $migration" -ForegroundColor Red
        exit 1
    }
}

Write-Host "`nAll migrations baselined successfully!" -ForegroundColor Green
Write-Host "You can now run 'npm run prisma:migrate:deploy' for future migrations." -ForegroundColor Cyan
