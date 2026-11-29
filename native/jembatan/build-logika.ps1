# Bangun Asisten.Jembatan.Logika.dll (C# 5, referensi dari folder FM27).  Pakai: powershell -File build-logika.ps1 [-Out <dll>] [-Src <cs>]
param([string]$Out = "$PSScriptRoot\Asisten.Jembatan.Logika.dll", [string]$Src = "$PSScriptRoot\Logika.cs")
$fm = (Get-Content "$PSScriptRoot\..\..\data\fm-dir.json" -Raw | ConvertFrom-Json).dir
$refs = @('dotnet\System.Private.CoreLib.dll', 'dotnet\System.Runtime.dll', 'dotnet\netstandard.dll', 'dotnet\System.Collections.dll', 'dotnet\System.Text.RegularExpressions.dll',
  'BepInEx\core\BepInEx.Core.dll', 'BepInEx\core\BepInEx.Unity.IL2CPP.dll', 'BepInEx\core\Il2CppInterop.Runtime.dll', 'BepInEx\core\Il2CppInterop.Common.dll', 'BepInEx\core\0Harmony.dll',
  'BepInEx\interop\Il2Cppmscorlib.dll', 'BepInEx\interop\FM.GamePlugin.dll', 'BepInEx\interop\SI.Interop.dll', 'BepInEx\interop\SI.Core.dll', 'BepInEx\interop\SI.Bindable.Reference.Core.dll', 'BepInEx\interop\SI.Bindable.dll') |
  ForEach-Object { "/r:$(Join-Path $fm $_)" }
& "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /noconfig /nostdlib+ /target:library "/out:$Out" @refs $Src
exit $LASTEXITCODE
