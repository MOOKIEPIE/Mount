$ErrorActionPreference = "Stop"
$app = Start-Process "src-tauri/target/release/mount.exe" -PassThru
function Measure-MountMemory([string]$label) {
  Start-Sleep -Seconds 12
  if ($app.HasExited) { throw "Mount closed during startup." }
  $all = Get-CimInstance Win32_Process
  $ids = @($app.Id)
  do {
    $children = @($all | Where-Object { $_.ParentProcessId -in $ids -and $_.ProcessId -notin $ids })
    $ids += @($children | ForEach-Object { $_.ProcessId })
  } while ($children.Count)
  $processes = Get-Process -Id $ids -ErrorAction SilentlyContinue
  $processes | Select-Object Name, Id, WorkingSet64, PrivateMemorySize64 | Format-Table
  $counters = Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object { $_.IDProcess -in $ids }
  if ($counters.Count -gt 0) {
    $mem = ($counters | Measure-Object -Property WorkingSetPrivate -Sum).Sum / 1MB
    Write-Output ("$label process tree private working set {0:N1} MiB" -f $mem)
  }
}
try {
  Measure-MountMemory "Idle"
  $app.Refresh()
  if ($app.MainWindowHandle -ne [IntPtr]::Zero) {
    Add-Type -Name MountWindow -Namespace Testing -MemberDefinition @'
[System.Runtime.InteropServices.DllImport("user32.dll")]
public static extern bool ShowWindowAsync(System.IntPtr handle, int show);
'@
    [void][Testing.MountWindow]::ShowWindowAsync($app.MainWindowHandle, 6)
    Measure-MountMemory "Minimized"
  }
} finally {
  if (!$app.HasExited) { Stop-Process -Id $app.Id }
}
