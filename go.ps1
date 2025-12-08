# Start backend
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\project-manager\backend; npm start'

# Start frontend
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\project-manager\frontend; npm start'
