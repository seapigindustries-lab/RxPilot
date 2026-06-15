@echo off
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
set PATH=%JAVA_HOME%\bin;%PATH%
cd /d C:\Users\kcron\Documents\Coding Projects\Medication Tracker\android
gradlew.bat assembleDebug
