# Phase 2b: Fix remaining Store/Brand include keys and result access
# Plus OrderItem → items in Order contexts

$files = Get-ChildItem -Path src -Recurse -Include *.ts,*.tsx
$modCount = 0
$changeLog = @()

foreach ($file in $files) {
    $content = Get-Content -LiteralPath $file.FullName -Raw
    if ($null -eq $content) { continue }
    $original = $content
    
    # TS2561: Store → store in include/select/where keys (20 errors)
    $content = $content -creplace '(?<=[\s{,(])Store:', 'store:'
    
    # TS2561: Brand → brand in include keys (1 error)
    $content = $content -creplace '(?<=[\s{,(])Brand:', 'brand:'
    
    # TS2551: .Store → .store result property access (50 errors)
    # Careful not to match .StoreStaff or .StoreId
    $content = $content -creplace '\.Store\b(?!Staff|Id|Request)', '.store'
    
    # TS2353: OrderItem → items in Order include/create keys (10 errors)
    $content = $content -creplace '(?<=[\s{,(])OrderItem:', 'items:'
    
    # Result access: .OrderItem → .items (if any)
    $content = $content -creplace '\.OrderItem\b', '.items'
    
    if ($content -cne $original) {
        Set-Content -LiteralPath $file.FullName -Value $content -NoNewline
        $changeLog += $file.FullName
        $modCount++
    }
}

"" | Out-Host
"PHASE 2b COMPLETE: Modified $modCount files" | Out-Host
$changeLog | ForEach-Object { "  Modified: $_" } | Out-Host
