Add-Type -AssemblyName System.Drawing
$ref1 = "C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\.user_uploaded\media_1793093684468_d1553160.png"
$img = [System.Drawing.Image]::FromFile($ref1)
Write-Host "Width: $($img.Width), Height: $($img.Height)"

# Also let's see composite image
$comp = "C:\Users\risha\.gemini\antigravity\brain\73846842-8c0e-47fe-ad71-5315252bf685\.user_uploaded\media_1793091662808_76e25d6a.jpg"
$imgComp = [System.Drawing.Image]::FromFile($comp)
Write-Host "Composite: Width: $($imgComp.Width), Height: $($imgComp.Height)"

$img.Dispose()
$imgComp.Dispose()

