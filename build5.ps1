$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:PATH = "$env:JAVA_HOME\bin;C:\Users\kcron\AppData\Local\Android\Sdk\platform-tools;C:\Users\kcron\AppData\Local\Android\Sdk\emulator;$env:PATH"
$env:ANDROID_HOME = "C:\Users\kcron\AppData\Local\Android\Sdk"
Set-Location "C:\Users\kcron\Documents\Coding Projects\Medication Tracker"

# First bundle the JS
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output android/app/src/main/assets/index.android.bundle --assets-dest android/app/src/main/res/

# Then build the APK
Set-Location "C:\Users\kcron\Documents\Coding Projects\Medication Tracker\android"
& ".\gradlew.bat" assembleDebug
