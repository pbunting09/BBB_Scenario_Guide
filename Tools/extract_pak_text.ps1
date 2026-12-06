# Extract text resources (.et, .conf, .layer, .ent, .c) from an Enfusion data.pak.
# Read-only on the pak. Also writes _pak_listing.csv with every file in the pak.
#
# Usage (in PowerShell):
#   powershell -ExecutionPolicy Bypass -File .\Tools\extract_pak_text.ps1 -Pak "<path>\data.pak" -OutDir "<output folder>"

param(
    [Parameter(Mandatory = $true)][string]$Pak,
    [Parameter(Mandatory = $true)][string]$OutDir,
    [string[]]$Extensions = @('.et', '.conf', '.layer', '.ent', '.c')
)

$ErrorActionPreference = 'Stop'
$ascii = [System.Text.Encoding]::ASCII
$utf8 = [System.Text.Encoding]::UTF8

$fs = [System.IO.File]::OpenRead($Pak)
$br = New-Object System.IO.BinaryReader($fs)

function Read-BE32 {
    $b = $br.ReadBytes(4)
    [Array]::Reverse($b)
    return [BitConverter]::ToUInt32($b, 0)
}

try {
    $magic = $ascii.GetString($br.ReadBytes(4))
    $null = $br.ReadBytes(4)
    $kind = $ascii.GetString($br.ReadBytes(4))
    if ($magic -ne 'FORM' -or $kind -ne 'PAC1') { throw "Not an Enfusion PAC1 file: $Pak" }

    # Find the FILE (index) chunk.
    $script:index = $null
    while ($fs.Position -lt $fs.Length) {
        $id = $ascii.GetString($br.ReadBytes(4))
        $size = Read-BE32
        if ($id -eq 'FILE') { $script:index = $br.ReadBytes([int]$size); break }
        $null = $fs.Seek([int64]$size, [System.IO.SeekOrigin]::Current)
    }
    if ($null -eq $script:index) { throw 'No FILE chunk found' }

    # Walk the directory tree in the index.
    $script:pos = 0
    $script:entries = New-Object System.Collections.Generic.List[object]

    function Walk([string]$parent) {
        $t = $script:index[$script:pos]
        $n = $script:index[$script:pos + 1]
        $name = $utf8.GetString($script:index, $script:pos + 2, $n)
        $script:pos += 2 + $n
        if ($parent -eq '') { $full = $name } else { $full = "$parent/$name" }
        if ($t -eq 0) {
            $count = [BitConverter]::ToUInt32($script:index, $script:pos)
            $script:pos += 4
            for ($i = 0; $i -lt $count; $i++) { Walk $full }
        }
        elseif ($t -eq 1) {
            $off = [BitConverter]::ToUInt32($script:index, $script:pos)
            $csize = [BitConverter]::ToUInt32($script:index, $script:pos + 4)
            $usize = [BitConverter]::ToUInt32($script:index, $script:pos + 8)
            $script:pos += 24
            $script:entries.Add([pscustomobject]@{ Path = $full; Offset = $off; CSize = $csize; Size = $usize })
        }
        else { throw "Unknown index entry type $t at $($script:pos)" }
    }
    Walk ''

    [System.IO.Directory]::CreateDirectory($OutDir) | Out-Null
    $script:entries | Select-Object Path, Size | Export-Csv -NoTypeInformation -Path (Join-Path $OutDir '_pak_listing.csv')

    $written = 0; $problems = 0
    foreach ($e in $script:entries) {
        $ext = [System.IO.Path]::GetExtension($e.Path).ToLower()
        if ($Extensions -notcontains $ext) { continue }
        $null = $fs.Seek([int64]$e.Offset, [System.IO.SeekOrigin]::Begin)
        $raw = $br.ReadBytes([int]$e.CSize)
        if ($e.CSize -ne $e.Size) {
            # zlib stream: skip the 2-byte header, inflate the rest.
            $ms = [System.IO.MemoryStream]::new($raw, 2, $raw.Length - 2)
            $ds = New-Object System.IO.Compression.DeflateStream($ms, [System.IO.Compression.CompressionMode]::Decompress)
            $outMs = [System.IO.MemoryStream]::new()
            $ds.CopyTo($outMs)
            $ds.Dispose()
            $data = $outMs.ToArray()
        }
        else { $data = $raw }
        if ($data.Length -ne $e.Size) { $problems++; Write-Warning "Size mismatch: $($e.Path)" }
        $dest = Join-Path $OutDir ($e.Path -replace '/', '\')
        [System.IO.Directory]::CreateDirectory((Split-Path $dest -Parent)) | Out-Null
        [System.IO.File]::WriteAllBytes($dest, $data)
        $written++
    }
    Write-Host "Pak files: $($script:entries.Count). Extracted text files: $written. Problems: $problems."
    Write-Host "Output: $OutDir"
}
finally {
    $br.Dispose()
    $fs.Dispose()
}
