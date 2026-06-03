# Database backup script for FEMS (Windows PowerShell)
param([string]$OutputDir = ".\backups")

$Timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupFile = Join-Path $OutputDir "fems_db_$Timestamp.sql"

New-Item -ItemType Directory -Force -Path $OutputDir | Out-Null

$Host_ = if ($env:DB_HOST) { $env:DB_HOST } else { "localhost" }
$Port = if ($env:DB_PORT) { $env:DB_PORT } else { "3306" }
$User = if ($env:DB_USER) { $env:DB_USER } else { "root" }
$Pass = if ($env:DB_PASSWORD) { $env:DB_PASSWORD } else { "k3v1n3mysql" }

Write-Host "Backing up fems_db to $BackupFile..."
& mysqldump -h $Host_ -P $Port -u $User "-p$Pass" --single-transaction fems_db | Out-File -Encoding utf8 $BackupFile

if ($LASTEXITCODE -eq 0) {
    Write-Host "Backup completed: $BackupFile"
} else {
    Write-Host "Backup failed!"
    exit 1
}
