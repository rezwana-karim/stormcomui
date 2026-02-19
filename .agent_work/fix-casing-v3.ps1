# Fix Prisma model accessor casing - PascalCase to camelCase
# v3: Uses -LiteralPath to handle [id] brackets in Next.js file paths
#     Uses -cne for case-sensitive comparison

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
    # Use -LiteralPath to handle brackets like [id] in Next.js paths
    $content = Get-Content -LiteralPath $file.FullName -Raw
    if ($null -eq $content) { continue }
    $original = $content
    foreach ($model in $models) {
        $camel = $model.Substring(0,1).ToLower() + $model.Substring(1)
        $content = $content.Replace("prisma.$model.", "prisma.$camel.")
    }
    # Use -cne for case-sensitive comparison
    if ($content -cne $original) {
        Set-Content -LiteralPath $file.FullName -Value $content -NoNewline
        $modCount++
    }
}

"DONE: Modified $modCount files" | Out-Host
