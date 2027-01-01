$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$checks = 0
$failures = [System.Collections.Generic.List[string]]::new()

function Assert-Template {
    param(
        [bool]$Condition,
        [string]$Message
    )

    $script:checks += 1
    if (-not $Condition) {
        $script:failures.Add($Message)
    }
}

$galleryPath = Join-Path $root "templates-workflow-apps.html"
$gallery = Get-Content -LiteralPath $galleryPath -Raw
$feedbackScript = Get-Content -LiteralPath (Join-Path $root "template-feedback.js") -Raw
$productPages = @(
    "program-evaluation-dashboard-template.html",
    "monthly-reporting-automation-template.html",
    "referral-service-tracker-template.html",
    "survey-reporting-template.html"
)

# Availability differs between the paid catalog, the free print sheets and the Excel previews.
$workbooks = [regex]::Match($gallery, '(?is)<section\b[^>]*id="catalog"[^>]*>.*?</section>').Value
Assert-Template ($workbooks.Contains("Excel workbook previews")) "gallery has a distinct Excel preview section"
Assert-Template ($workbooks.Contains("Workbook downloads are not yet available")) "only previews are offered for Excel workbooks"
Assert-Template ([regex]::Matches($workbooks, '(?i)href="[^"]+-sample\.html\?v=3"').Count -eq $productPages.Count) "Excel gallery opens four versioned dashboard samples"
Assert-Template ($workbooks -notmatch '(?i)gumroad|checkout\.html|Essential Insights|<form\b|\bdownload\s*=') "the Excel previews grant no purchase, download or analysis entitlement"
Assert-Template (-not [regex]::IsMatch($gallery, '(?i)href="[^"]+\.xlsx(?:[?#][^"]*)?"')) "gallery exposes no direct workbook link"
Assert-Template ($gallery.Contains('id="template-feedback-form"') -and $gallery.Contains('action="https://formspree.io/f/xlgqqdok"') -and $gallery.Contains('method="post"')) "feedback form uses the approved Formspree endpoint"
Assert-Template (-not [regex]::IsMatch($gallery, '(?i)<input\b[^>]*type="file"')) "feedback form accepts no file upload"
foreach ($field in @("templateUsed", "experienceRating", "starterFeedback", "feedbackUseAgreement", "templateSafetyAgreement")) {
    Assert-Template ([regex]::IsMatch($gallery, "(?i)name=`"$([regex]::Escape($field))`"[^>]*\brequired\b")) "feedback form requires $field"
}
Assert-Template ($gallery.Contains('name="_gotcha"') -and $gallery.Contains('tabindex="-1"')) "feedback form includes a honeypot"
Assert-Template ($gallery.Contains("Do not paste spreadsheet data") -and $gallery.Contains("does not provide a download, purchase, analysis, or customer account")) "feedback form states its data and capability boundaries"
Assert-Template ($feedbackScript.Contains('headers: { Accept: "application/json" }') -and $feedbackScript.Contains('if (!response.ok)')) "feedback script handles Formspree responses"
Assert-Template ($feedbackScript.Contains("emailInput.value.trim()") -and $feedbackScript.Contains("!followUpConsent.checked")) "feedback script requires consent for optional email follow-up"
Assert-Template ($feedbackScript.Contains("form.reset()") -and $feedbackScript.Contains("successMessage.hidden = false")) "feedback script resets after success"
Assert-Template ($feedbackScript.Contains("hello@programmetrics.io") -and $feedbackScript.Contains("without attaching files")) "feedback script provides a bounded fallback"

$accessScript = '<script src="accessibility.js?v=1" defer></script>'
$languageScript = '<script src="pm-language.js?v=3" defer></script>'
$languageDigest = [Convert]::ToBase64String([System.Security.Cryptography.SHA256]::HashData([System.IO.File]::ReadAllBytes((Join-Path $root 'pm-language.js'))))
$sampleLanguageScript = '<script src="pm-language.js?v=3" defer integrity="sha256-' + $languageDigest + '"></script>'
$panelBytes = [System.IO.File]::ReadAllBytes((Join-Path $root 'accessibility.js'))
$panelDigest = [Convert]::ToBase64String([System.Security.Cryptography.SHA256]::HashData($panelBytes))
$sampleScript = '<script src="accessibility.js?v=1" defer integrity="sha256-' + $panelDigest + '"></script>'

foreach ($page in $productPages) {
    $path = Join-Path $root $page
    Assert-Template (Test-Path -LiteralPath $path -PathType Leaf) "$page exists"
    $content = Get-Content -LiteralPath $path -Raw
    $samplePage = $page.Replace('-template.html', '-sample.html')
    $samplePath = Join-Path $root $samplePage
    Assert-Template ($workbooks.Contains('href="' + $samplePage + '?v=3"')) "gallery links to $samplePage"
    Assert-Template ($content.Contains('href="' + $samplePage + '?v=3">Open interactive dashboard') -and (Test-Path -LiteralPath $samplePath -PathType Leaf)) "$page opens a separate dashboard"
    $sample = Get-Content -LiteralPath $samplePath -Raw
    Assert-Template ($sample.Contains('href="' + $page + '?v=3"') -and $sample.Contains('Fictional data')) "$samplePage returns to its template and identifies the example"
    Assert-Template (-not [regex]::IsMatch($sample.Replace($sampleScript, '').Replace($sampleLanguageScript, ''), '(?i)<(?:script|form)\b|\bdownload\s*=|\.xlsx')) "$samplePage exposes no workbook, submissions or unapproved scripts"
    Assert-Template ($content.Contains("Email-verified downloads are not available yet.")) "$page states download availability"
    Assert-Template (-not [regex]::IsMatch($content.Replace($accessScript, '').Replace($languageScript, ''), '(?i)<(?:form|input|button|script)\b|\bdownload\s*=')) "$page offers a preview without collection, disabled controls or distribution"
    Assert-Template (-not [regex]::IsMatch($content, '(?i)href="[^"]+\.xlsx(?:[?#][^"]*)?"')) "$page exposes no direct workbook link"
    Assert-Template (-not [regex]::IsMatch($content, '(?i)mailto:[^"]*(?:buy|purchase|order)')) "$page exposes no purchase email shortcut"
}

# Print sheets use their own assets and may read the existing language preference only.
foreach ($name in @("shift-sheets", "review-sheet")) {
    $folder = Join-Path $root "resources"
    $sheet = Get-Content -LiteralPath (Join-Path $folder "$name.html") -Raw
    $source = Get-Content -LiteralPath (Join-Path $folder "$name.js") -Raw
    $style = Get-Content -LiteralPath (Join-Path $folder "$name.css") -Raw
    $scripts = [regex]::Matches($sheet, '(?is)<script\b[^>]*>.*?</script>')
    $scriptPattern = '(?i)^\s*<script\b[^>]*\bsrc="' + $name + '\.js(?:\?v=[\w.-]+)?"[^>]*>\s*</script>$'
    $stylePattern = '(?i)<link\b[^>]*\bhref="' + $name + '\.css(?:\?v=[\w.-]+)?"'
    Assert-Template ($scripts.Count -eq 1 -and $scripts[0].Value -match $scriptPattern) "$name loads only its paired local script"
    Assert-Template ($sheet -match $stylePattern -and $style -match '@media\s+print\b') "$name uses its own print stylesheet"
    Assert-Template ($sheet.Contains('data-lang="en"') -and $sheet.Contains('data-lang="es"') -and $sheet.Contains('id="print"') -and $sheet.Contains('id="blank"') -and $source.Contains('window.print(')) "$name supports both languages and blank or completed printouts"
    Assert-Template ($sheet.Contains("connect-src 'none'") -and $sheet.Contains("form-action 'none'") -and $sheet.Contains("frame-src 'none'")) "$name blocks network requests, submissions and frames"
    Assert-Template ($sheet -notmatch '(?i)<(?:form|iframe)\b|\bon(?:click|load|change|input)\s*=|gumroad|checkout\.html|\.xlsx' -and ($sheet + $source) -notmatch '(?i)\btype\s*=\s*["'']?file\b') "$name has no checkout, upload or workbook distribution"
    $remaining = $source -replace 'localStorage\.getItem\(["'']pm-language["'']\)', ''
    Assert-Template ($remaining -notmatch '(?i)\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket|EventSource|postMessage|localStorage|sessionStorage|indexedDB|caches|serviceWorker|gtag|dataLayer|fbq)\b|document\.cookie|https?://') "$name sends and stores no sheet data"
}

$trackedWorkbooks = @(& git -C $root ls-files "*.xlsx")
Assert-Template ($LASTEXITCODE -eq 0) "tracked-file inventory is available"
Assert-Template ($trackedWorkbooks.Count -eq 0) "public repository tracks no workbook binaries"

$workingWorkbooks = @(Get-ChildItem -LiteralPath $root -Recurse -File -Filter "*.xlsx" -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notmatch '[\\/]\.git[\\/]' })
Assert-Template ($workingWorkbooks.Count -eq 0) "public website worktree contains no workbook binaries"

if ($failures.Count -gt 0) {
    foreach ($failure in $failures) {
        Write-Error "FAILED: $failure" -ErrorAction Continue
    }
    Write-Output "Template distribution checks failed: $($failures.Count) of $checks"
    exit 1
}

Write-Output "Template distribution checks passed: $checks"
