$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$story = Join-Path $root 'story.json'
$sample = Join-Path $root 'samples/nbill27-asset-showcase.story.json'
$backup = Join-Path $root 'story.json.nbill27-test-backup'

if (!(Test-Path $sample)) { throw "Showcase story not found: $sample" }
if (Test-Path $backup) { throw "Backup already exists: $backup. Restore or inspect it before running again." }
Copy-Item $story $backup
try {
  Copy-Item $sample $story -Force
  Write-Host 'Checking Nbill27 model showcase story...' -ForegroundColor Cyan
  & node (Join-Path $root 'render.mjs') check
  if ($LASTEXITCODE -ne 0) { throw 'render.mjs check failed.' }
  Write-Host 'Rendering stills at 2s, 4s and 6s...' -ForegroundColor Cyan
  & node (Join-Path $root 'render.mjs') stills '2,4,6'
  if ($LASTEXITCODE -ne 0) { throw 'Still rendering failed.' }
  Write-Host 'Inspect template/stills/sheet.jpg before creating a video.' -ForegroundColor Green
  Write-Host 'The original story.json will now be restored.' -ForegroundColor Green
}
finally {
  if (Test-Path $backup) {
    Move-Item $backup $story -Force
  }
}
