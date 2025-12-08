<#
.SYNOPSIS
    Launches the BET.Merouani Manager with a splash screen and progress indicator.
#>

Add-Type -AssemblyName PresentationFramework

# Get script directory
$ScriptPath = Split-Path -Parent $MyInvocation.MyCommand.Definition
$BatchFile = Join-Path $ScriptPath "Start Server Mode.bat"
$IconFile = Join-Path $ScriptPath "icon.ico"

# XAML for Splash Screen
$xaml = @"
<Window xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="BET.Merouani Manager" Height="300" Width="500" WindowStyle="None" ResizeMode="NoResize" WindowStartupLocation="CenterScreen" Background="#FFFFFF" AllowsTransparency="True">
    <Border BorderBrush="#DDDDDD" BorderThickness="1" CornerRadius="10" Background="White">
        <Grid Margin="20">
            <Grid.RowDefinitions>
                <RowDefinition Height="*"/>
                <RowDefinition Height="Auto"/>
                <RowDefinition Height="Auto"/>
            </Grid.RowDefinitions>
            
            <StackPanel Grid.Row="0" VerticalAlignment="Center" HorizontalAlignment="Center">
                <TextBlock Text="BET.Merouani" FontSize="28" FontWeight="Bold" Foreground="#333333" HorizontalAlignment="Center"/>
                <TextBlock Text="Manager" FontSize="24" Foreground="#666666" HorizontalAlignment="Center" Margin="0,5,0,0"/>
            </StackPanel>

            <TextBlock Name="StatusText" Grid.Row="1" Text="Démarrage des services..." Margin="0,0,0,10" Foreground="#888888" HorizontalAlignment="Center"/>
            
            <ProgressBar Name="ProgressBar" Grid.Row="2" Height="6" Background="#EEEEEE" Foreground="#007AFF" BorderThickness="0"/>
        </Grid>
    </Border>
</Window>
"@

# Create Window
$reader = [System.Xml.XmlReader]::Create([System.IO.StringReader]::new($xaml))
$window = [System.Windows.Markup.XamlReader]::Load($reader)
$progressBar = $window.FindName("ProgressBar")
$statusText = $window.FindName("StatusText")

# Start Process Function
$job = $null

$window.Add_ContentRendered({
    $script:job = Start-Job -ScriptBlock {
        param($path)
        Start-Process -FilePath $path -WindowStyle Hidden -PassThru
    } -ArgumentList $BatchFile
    
    # Start monitoring loop
    $timer = New-Object System.Windows.Threading.DispatcherTimer
    $timer.Interval = [TimeSpan]::FromMilliseconds(500)
    $timer.Add_Tick({
        param($sender, $e)
        
        # Check MongoDB
        $mongo = Test-NetConnection -ComputerName localhost -Port 27017 -InformationLevel Quiet
        
        # Check Backend
        $backend = Test-NetConnection -ComputerName localhost -Port 5000 -InformationLevel Quiet
        
        # Check Frontend
        $frontend = Test-NetConnection -ComputerName localhost -Port 3000 -InformationLevel Quiet
        
        $progress = 10
        if ($mongo) { $progress += 30 }
        if ($backend) { $progress += 30 }
        if ($frontend) { $progress += 30 }
        
        $progressBar.Value = $progress
        
        if ($mongo -and !$backend) { $statusText.Text = "Démarrage de la base de données..." }
        elseif ($backend -and !$frontend) { $statusText.Text = "Démarrage du serveur..." }
        elseif ($frontend) { 
            $statusText.Text = "Lancement de l'application..." 
            $progressBar.Value = 100
            
            # Wait a moment then close
            Start-Sleep -Milliseconds 1000
            $window.Close()
        }
    })
    $timer.Start()
})

$window.ShowDialog() | Out-Null
