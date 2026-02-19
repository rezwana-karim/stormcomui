param()

$ErrorActionPreference = 'Stop'

$models = @(
    @('FacebookInventorySnapshot','facebookInventorySnapshot'),
    @('FacebookCheckoutSession','facebookCheckoutSession'),
    @('ProductAttributeValue','productAttributeValue'),
    @('FacebookConversation','facebookConversation'),
    @('FacebookIntegration','facebookIntegration'),
    @('FacebookWebhookLog','facebookWebhookLog'),
    @('InventoryReservation','inventoryReservation'),
    @('FacebookOAuthState','facebookOAuthState'),
    @('PlatformActivity','platformActivity'),
    @('ProductAttribute','productAttribute'),
    @('FacebookBatchJob','facebookBatchJob'),
    @('ProductVariant','productVariant'),
    @('FacebookProduct','facebookProduct'),
    @('FacebookMessage','facebookMessage'),
    @('ConversionEvent','conversionEvent'),
    @('WebhookDelivery','webhookDelivery'),
    @('VerificationToken','verificationToken'),
    @('CustomRoleRequest','customRoleRequest'),
    @('InventoryLog','inventoryLog'),
    @('DiscountCode','discountCode'),
    @('FacebookOrder','facebookOrder'),
    @('StoreRequest','storeRequest'),
    @('PaymentAttempt','paymentAttempt'),
    @('Notification','notification'),
    @('ProjectMember','projectMember'),
    @('Membership','membership'),
    @('OrderItem','orderItem'),
    @('Fulfillment','fulfillment'),
    @('StoreStaff','storeStaff'),
    @('AuditLog','auditLog'),
    @('RateLimit','rateLimit'),
    @('CustomRole','customRole'),
    @('Organization','organization'),
    @('Customer','customer'),
    @('Category','category'),
    @('Webhook','webhook'),
    @('Product','product'),
    @('Account','account'),
    @('Session','session'),
    @('Project','project'),
    @('Review','review'),
    @('Brand','brand'),
    @('Order','order'),
    @('Store','store'),
    @('User','user')
)

$files = Get-ChildItem -Path "src" -Recurse -Include "*.ts","*.tsx"
$modCount = 0
$totalReplacements = 0

foreach ($file in $files) {
    try {
        $content = [System.IO.File]::ReadAllText($file.FullName)
        $original = $content
        
        foreach ($m in $models) {
            $pascal = $m[0]
            $camel = $m[1]
            $pattern = "prisma\.$pascal(?=\.|\.)" 
            # Use lookahead for . which follows model name like prisma.User.findMany
            $content = $content -creplace "prisma\.$pascal\.", "prisma.$camel."
        }
        
        if ($content -ne $original) {
            [System.IO.File]::WriteAllText($file.FullName, $content)
            $modCount++
        }
    } catch {
        Write-Host "ERROR on $($file.Name): $_"
    }
}

Write-Host "Modified: $modCount files"
