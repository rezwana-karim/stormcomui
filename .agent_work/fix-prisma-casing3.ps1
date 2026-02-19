param()

$ErrorActionPreference = 'Stop'

# All Prisma models - longest first to avoid partial matches
$models = @(
    'FacebookInventorySnapshot',
    'FacebookCheckoutSession',
    'ProductAttributeValue',
    'FacebookConversation',
    'FacebookIntegration',
    'FacebookWebhookLog',
    'InventoryReservation',
    'FacebookOAuthState',
    'PlatformActivity',
    'ProductAttribute',
    'FacebookBatchJob',
    'ProductVariant',
    'FacebookProduct',
    'FacebookMessage',
    'ConversionEvent',
    'WebhookDelivery',
    'VerificationToken',
    'CustomRoleRequest',
    'InventoryLog',
    'DiscountCode',
    'FacebookOrder',
    'StoreRequest',
    'PaymentAttempt',
    'Notification',
    'ProjectMember',
    'Membership',
    'OrderItem',
    'Fulfillment',
    'StoreStaff',
    'AuditLog',
    'RateLimit',
    'CustomRole',
    'Organization',
    'Customer',
    'Category',
    'Webhook',
    'Product',
    'Account',
    'Session',
    'Project',
    'Review',
    'Brand',
    'Order',
    'Store',
    'User'
)

function ToCamelCase($s) {
    return $s.Substring(0,1).ToLower() + $s.Substring(1)
}

$files = Get-ChildItem -Path "src" -Recurse -Include "*.ts","*.tsx"
$modCount = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    if ($null -eq $content) { continue }
    $original = $content
    
    foreach ($model in $models) {
        $camel = ToCamelCase $model
        # Replace prisma.ModelName. with prisma.modelName.
        $content = $content.Replace("prisma.$model.", "prisma.$camel.")
    }
    
    if ($content -ne $original) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        $modCount++
    }
}

Write-Host "Modified: $modCount files"
