# Phase 2: Fix Prisma include/select/where property casing + result access casing
# Based on TS2551 and TS2561 error analysis
# Using -creplace for case-sensitive regex, -LiteralPath for [id] bracket paths

$files = Get-ChildItem -Path src -Recurse -Include *.ts,*.tsx
$modCount = 0
$changeLog = @()

foreach ($file in $files) {
    $content = Get-Content -LiteralPath $file.FullName -Raw
    if ($null -eq $content) { continue }
    $original = $content
    
    # ===== TS2561 FIXES: Include/select/where/count/create property key casing =====
    # These are PascalCase keys in Prisma query object literals
    
    # Membership → memberships (26 errors - always plural in Prisma)
    $content = $content -creplace '\bMembership:', 'memberships:'
    
    # StoreStaff → storeStaff (3 errors - camelCase in Prisma)
    $content = $content -creplace '\bStoreStaff:', 'storeStaff:'
    
    # Organization → organization in object keys (13 errors)
    $content = $content -creplace '(?<=[\s{,(])Organization:', 'organization:'
    
    # Customer → customer in object keys (10 errors)
    $content = $content -creplace '(?<=[\s{,(])Customer:', 'customer:'
    
    # Category → category in object keys (7 errors)
    $content = $content -creplace '(?<=[\s{,(])Category:', 'category:'
    
    # ===== TS2551 FIXES: Result property access casing =====
    # .Organization → .organization (51 errors - result property access)
    $content = $content -creplace '\.Organization\b', '.organization'
    
    # .Membership → .memberships (if any - related to include fixes above)
    $content = $content -creplace '\.Membership\b', '.memberships'
    
    # .StoreStaff → .storeStaff (if any)
    $content = $content -creplace '\.StoreStaff\b', '.storeStaff'
    
    if ($content -cne $original) {
        Set-Content -LiteralPath $file.FullName -Value $content -NoNewline
        $changeLog += $file.FullName
        $modCount++
    }
}

"" | Out-Host
"PHASE 2 COMPLETE: Modified $modCount files" | Out-Host
"" | Out-Host
$changeLog | ForEach-Object { "  Modified: $_" } | Out-Host
