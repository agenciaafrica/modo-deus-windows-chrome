# ==============================================================================
# MODO DEUS + WINDOWS-MCP — PowerShell Automation Suite
# ==============================================================================
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# PATH: Modo Deus CLI (dom-auto, win-auto, agy-vault) + Windows-MCP
$modoDeusBin = "$env:USERPROFILE\.gemini\config\plugins\modo-deus-universal-ai\bin"
$winMcpBin   = "D:\MR.ROBOT\Windows-MCP-main\.venv\Scripts"
$gitBin      = "$env:USERPROFILE\.local\tools\git\cmd"
$ghBin       = "$env:USERPROFILE\.local\tools\gh\bin"
foreach ($p in @($modoDeusBin, $winMcpBin, $gitBin, $ghBin)) {
    if ((Test-Path $p) -and ($env:PATH -notlike "*$p*")) {
        $env:PATH = "$env:PATH;$p"
    }
}

# --- Windows-MCP Service Controls ---
function Start-WindowsMCP {
    Start-ScheduledTask -TaskName windows-mcp-server
    Write-Host "Windows-MCP iniciado (http://127.0.0.1:8000/mcp)" -ForegroundColor Green
}

function Stop-WindowsMCP {
    Stop-ScheduledTask -TaskName windows-mcp-server
    Write-Host "Windows-MCP parado." -ForegroundColor Yellow
}

function Status-WindowsMCP {
    $task = Get-ScheduledTask -TaskName windows-mcp-server -ErrorAction SilentlyContinue
    $port = (Test-NetConnection -ComputerName 127.0.0.1 -Port 8000 -WarningAction SilentlyContinue).TcpTestSucceeded
    [PSCustomObject]@{
        TaskState = $task.State
        Port8000  = $port
        Endpoint  = "http://127.0.0.1:8000/mcp"
    }
}

# --- Direct Windows-MCP Tool Caller ---
function Invoke-WindowsMCP {
    param(
        [Parameter(Mandatory)][string]$Tool,
        [hashtable]$Params = @{}
    )
    $jsonParams = ($Params | ConvertTo-Json -Compress -Depth 5)
    $py = "import requests,json,sys; s=requests.Session(); h={'Accept':'application/json, text/event-stream','Content-Type':'application/json'}; r=s.post('http://127.0.0.1:8000/mcp',headers=h,json={'jsonrpc':'2.0','id':1,'method':'initialize','params':{'protocolVersion':'2024-11-05','capabilities':{},'clientInfo':{'name':'ps','version':'1.0'}}}); h['mcp-session-id']=r.headers.get('mcp-session-id'); s.post('http://127.0.0.1:8000/mcp',headers=h,json={'jsonrpc':'2.0','method':'notifications/initialized'}); r2=s.post('http://127.0.0.1:8000/mcp',headers=h,json={'jsonrpc':'2.0','id':2,'method':'tools/call','params':{'name':sys.argv[1],'arguments':json.loads(sys.argv[2])}}); print(r2.text)"
    & "D:\MR.ROBOT\Windows-MCP-main\.venv\Scripts\python.exe" -c $py $Tool $jsonParams
}

function Open-App {
    param([Parameter(Mandatory)][string]$Name)
    Invoke-WindowsMCP -Tool "App" -Params @{ mode = "launch"; name = $Name }
}

# --- System & Performance Helpers ---
function Clean-Temp {
    $before = (Get-ChildItem $env:TEMP -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
    Get-ChildItem $env:TEMP -Force -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    $after = (Get-ChildItem $env:TEMP -Recurse -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum
    Write-Host ("Liberados: {0} MB em %TEMP%" -f [math]::Round(($before - $after)/1MB, 2)) -ForegroundColor Cyan
}

function Status-System {
    $os = Get-CimInstance Win32_OperatingSystem
    $dns = (Get-DnsClientServerAddress -InterfaceIndex 4 -AddressFamily IPv4 -ErrorAction SilentlyContinue).ServerAddresses -join ", "
    $task = (Get-ScheduledTask -TaskName windows-mcp-server -ErrorAction SilentlyContinue).State
    [PSCustomObject]@{
        RAM_Livre_GB = [math]::Round($os.FreePhysicalMemory / 1MB, 2)
        RAM_Total_GB = [math]::Round($os.TotalVisibleMemorySize / 1MB, 2)
        DNS_WiFi     = $dns
        WindowsMCP   = $task
    }
}

function ModoDeus-Help {
    Write-Host "`n=== COMANDOS MODO DEUS (PowerShell) ===" -ForegroundColor Cyan
    Write-Host "  dom-auto      : Automação DOM headless (auto, graphify, table, api, run)"
    Write-Host "  win-auto      : Automação CLI Windows (windows, tree, click-ui, type, hotkey)"
    Write-Host "  agy-vault     : Cofre de credenciais zero-leak (set, get, list, del)"
    Write-Host "  windows-mcp   : CLI do servidor Windows-MCP"
    Write-Host "  Start-WindowsMCP / Stop-WindowsMCP / Status-WindowsMCP"
    Write-Host "  Open-App <nome> : Abre qualquer app na área de trabalho via Windows-MCP"
    Write-Host "  Invoke-WindowsMCP -Tool <nome> -Params @{...}"
    Write-Host "  Clean-Temp    : Limpa arquivos temporários"
    Write-Host "  Status-System : Mostra RAM, DNS e Windows-MCP`n"
}
