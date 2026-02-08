# Artifact Installation Script
# Downloads 51 artifacts from awesome-copilot repository

$ErrorActionPreference = "Continue"
$ProgressPreference = 'SilentlyContinue'  # Speed up Invoke-WebRequest

Write-Host "=== Awesome Copilot Artifact Installation ===" -ForegroundColor Cyan
Write-Host ""

# Parseing JSON analysis
$json = Get-Content 'artifact-analysis-result.json' -Raw | ConvertFrom-Json
$toInstall = @()

# Extract all artifacts with INSTALL recommendation
foreach ($collection in $json.PSObject.Properties) {
    if ($collection.Name -eq 'summary') { continue }
    
    foreach ($item in $collection.Value.items) {
        if ($item.recommendation -eq 'INSTALL') {
            $filename = Split-Path $item.url -Leaf
            $targetDir = switch ($item.type) {
                'instruction' { '.github/instructions' }
                'agent' { '.github/agents' }
                'prompt' { '.github/prompts' }
                'skill' { 
                    # Extract skill folder name from URL
                    $skillName = ($item.url -split '/skills/')[1] -replace '/SKILL\.md$', ''
                    ".github/skills/$skillName"
                }
            }
            
            $toInstall += [PSCustomObject]@{
                Name = $item.name
                Type = $item.type
                URL = $item.url
                Filename = $filename
                TargetDir = $targetDir
                Source = $collection.Name
            }
        }
    }
}

Write-Host "Total artifacts to install: $($toInstall.Count)" -ForegroundColor Green
Write-Host ""
Write-Host "Breakdown by type:" -ForegroundColor Yellow
$toInstall | Group-Object Type | Sort-Object Name | ForEach-Object {
    Write-Host "  $($_.Name): $($_.Count)" -ForegroundColor White
}
Write-Host ""

# Track results
$results = @{
    Success = @()
    Failed = @()
}

# Download each artifact
$counter = 0
foreach ($artifact in $toInstall) {
    $counter++
    Write-Host "[$counter/$($toInstall.Count)] Downloading: $($artifact.Name)" -ForegroundColor Cyan
    Write-Host "    Type: $($artifact.Type) | File: $($artifact.Filename)" -ForegroundColor Gray
    
    # Create target directory if needed
    $targetPath = Join-Path $PWD $artifact.TargetDir
    if (-not (Test-Path $targetPath)) {
        New-Item -ItemType Directory -Path $targetPath -Force | Out-Null
        Write-Host "    Created directory: $($artifact.TargetDir)" -ForegroundColor DarkGray
    }
    
    # Download file
    $outputFile = Join-Path $targetPath $artifact.Filename
    try {
        Invoke-WebRequest -Uri $artifact.URL -OutFile $outputFile -ErrorAction Stop
        Write-Host "    ✓ Saved to: $($artifact.TargetDir)/$($artifact.Filename)" -ForegroundColor Green
        $results.Success += $artifact
    }
    catch {
        Write-Host "    ✗ FAILED: $($_.Exception.Message)" -ForegroundColor Red
        $results.Failed += [PSCustomObject]@{
            Artifact = $artifact
            Error = $_.Exception.Message
        }
    }
    Write-Host ""
}

# Generate summary report
Write-Host "=== Installation Summary ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Successfully installed: $($results.Success.Count)/$($toInstall.Count)" -ForegroundColor Green

if ($results.Success.Count -gt 0) {
    Write-Host ""
    Write-Host "Installed artifacts by directory:" -ForegroundColor Yellow
    $results.Success | Group-Object TargetDir | Sort-Object Name | ForEach-Object {
        Write-Host "  $($_.Name)/ ($($_.Count) files)" -ForegroundColor White
        $_.Group | ForEach-Object {
            Write-Host "    - $($_.Filename)" -ForegroundColor Gray
        }
    }
}

if ($results.Failed.Count -gt 0) {
    Write-Host ""
    Write-Host "Failed downloads: $($results.Failed.Count)" -ForegroundColor Red
    $results.Failed | ForEach-Object {
        Write-Host "  - $($_.Artifact.Name): $($_.Error)" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Installation complete!" -ForegroundColor Cyan

# Export summary to JSON
$summaryReport = @{
    Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    TotalArtifacts = $toInstall.Count
    Successful = $results.Success.Count
    Failed = $results.Failed.Count
    ByDirectory = $results.Success | Group-Object TargetDir | ForEach-Object {
        @{
            Directory = $_.Name
            Count = $_.Count
            Files = $_.Group | ForEach-Object { $_.Filename }
        }
    }
    FailedArtifacts = $results.Failed | ForEach-Object {
        @{
            Name = $_.Artifact.Name
            URL = $_.Artifact.URL
            Error = $_.Error
        }
    }
}

$summaryReport | ConvertTo-Json -Depth 10 | Out-File "artifact-installation-summary.json" -Encoding UTF8
Write-Host "Detailed summary saved to: artifact-installation-summary.json" -ForegroundColor Gray
