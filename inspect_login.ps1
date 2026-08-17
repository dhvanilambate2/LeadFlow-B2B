$url = "https://outreach.justdigitalgurus.com/login"
$response = Invoke-WebRequest -Uri $url -SessionVariable webSession
Write-Host "Status Code:" $response.StatusCode
$response.Content | Out-File -FilePath "login.html" -Encoding utf8

Write-Host "--- FORMS FOUND ---"
$formMatches = [regex]::Matches($response.Content, "(?i)<form[\s\S]*?</form>")
foreach ($m in $formMatches) {
    Write-Host "FORM:"
    Write-Host $m.Value
    Write-Host "--------------------"
}

Write-Host "--- SCRIPTS / LINKS ---"
$scriptMatches = [regex]::Matches($response.Content, "(?i)<script[\s\S]*?</script>")
foreach ($s in $scriptMatches) {
    if ($s.Value -match "src=`"([^`"]+)`"" -or $s.Value -match "src='([^']+)'") {
        Write-Host "Script src:" $matches[1]
    }
}
