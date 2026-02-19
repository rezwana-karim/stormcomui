# Fix Prisma model accessor casing - PascalCase to camelCase
# Run from the project root: . .\.agent_work\fix-casing.ps1

$models = @(
    'FacebookInventorySnapshot','FacebookCheckoutSession','ProductAttributeValue',
    'FacebookConversation','FacebookIntegration','FacebookWebhookLog',
    'InventoryReservation','FacebookOAuthState','PlatformActivity',
    'ProductAttribute','FacebookBatchJob','ProductVariant',
    'FacebookProduct','FacebookMessage','ConversionEvent',
    'WebhookDelivery','VerificationToken','CustomRoleRequest',
    'InventoryLog','DiscountCode','FacebookOrder','StoreRequest',
    'PaymentAttempt','Notification','ProjectMember','Membership',
    'OrderItem','Fulfillment','StoreStaff','AuditLog','RateLimit',
    'CustomRole','Organization','Customer','Category','Webhook',
    'Product','Account','Session','Project','Review','Brand',
    'Order','Store','User'
)

$files = Get-ChildItem -Path src -Recurse -Include *.ts,*.tsx
$modCount = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    if ($null -eq $content) { continue }
    $original = $content
    foreach ($model in $models) {
        $camel = $model.Substring(0,1).ToLower() + $model.Substring(1)
        $content = $content.Replace("prisma.$model.", "prisma.$camel.")
    }
    if ($content -ne $original) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        $modCount++
    }
}

"DONE: Modified $modCount files" | Out-Host
