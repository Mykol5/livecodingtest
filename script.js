
        // Initial doctor data
        const initialDoctors = [
            { id: 1, name: 'Dr. Sarah Chen', department: 'Emergency', baseStress: 65, volatility: 15 },
            { id: 2, name: 'Dr. James Wilson', department: 'ICU', baseStress: 72, volatility: 12 },
            { id: 3, name: 'Dr. Maria Garcia', department: 'Cardiology', baseStress: 58, volatility: 18 },
            { id: 4, name: 'Dr. David Kim', department: 'Neurology', baseStress: 45, volatility: 20 },
            { id: 5, name: 'Dr. Lisa Patel', department: 'Pediatrics', baseStress: 52, volatility: 14 }
        ];

        // State management
        let activeDoctors = [...initialDoctors];
        let restingDoctors = [];
        let stressHistory = new Map(); 
        const HISTORY_SIZE = 6; 

        // UI update throttle
        let lastUIUpdate = 0;
        const UI_UPDATE_INTERVAL = 3000; // Update UI every 3 seconds

        // Moving average calculation
        function calculateMovingAverage(doctorId, newStress) {
            if (!stressHistory.has(doctorId)) {
                stressHistory.set(doctorId, []);
            }
            
            const history = stressHistory.get(doctorId);
            history.push(newStress);
            
            // Keep only last N readings
            if (history.length > HISTORY_SIZE) {
                history.shift();
            }
            
            // Calculate average
            const sum = history.reduce((acc, val) => acc + val, 0);
            return Math.round(sum / history.length);
        }

        // Generate realistic stress variation (random walk within bounds)
        function generateStressUpdate(doctor) {
            const change = (Math.random() - 0.5) * doctor.volatility;
            let newStress = doctor.baseStress + change;
            
            // Add occasional spikes for realism
            if (Math.random() < 0.1) {
                newStress += Math.random() * 20;
            }
            
            // Keep within 0-100 range
            return Math.min(100, Math.max(0, Math.round(newStress)));
        }

        // Update stress scores (runs every 500ms)
        function updateStressScores() {
            activeDoctors = activeDoctors.map(doctor => {
                const rawStress = generateStressUpdate(doctor);
                const smoothedStress = calculateMovingAverage(doctor.id, rawStress);
                
                return {
                    ...doctor,
                    baseStress: smoothedStress, // Update the stored stress
                    rawStress: rawStress // Keep raw for debugging if needed
                };
            });
        }

        // Render the UI (throttled to every 3 seconds)
        function renderDashboard() {
            const now = Date.now();
            if (now - lastUIUpdate < UI_UPDATE_INTERVAL) {
                return;
            }
            lastUIUpdate = now;

            // Update timestamp
            document.getElementById('lastUpdated').textContent = 
                `Last updated: ${new Date().toLocaleTimeString()}`;

            // Render active doctors
            const activeContainer = document.getElementById('activeDoctors');
            activeContainer.innerHTML = activeDoctors.map(doctor => `
                <div class="card" data-id="${doctor.id}">
                    <div class="card-header">
                        <div>
                            <div class="doctor-name">${doctor.name}</div>
                            <div class="department">${doctor.department}</div>
                        </div>
                    </div>
                    
                    <div class="stress-container">
                        <div class="stress-header">
                            <span class="stress-label">Live Stress</span>
                            <span class="stress-value ${doctor.baseStress > 80 ? 'high' : ''}">
                                ${doctor.baseStress}%
                            </span>
                        </div>
                        <div class="stress-bar">
                            <div class="stress-fill ${doctor.baseStress > 80 ? 'high' : ''}" 
                                 style="width: ${doctor.baseStress}%"></div>
                        </div>
                    </div>

                    <button class="break-btn" 
                            onclick="handleBreakRequest(${doctor.id})"
                            ${doctor.baseStress > 80 ? '' : 'disabled'}>
                        ${doctor.baseStress > 80 ? 'Suggest Break' : 'Stress too low for break'}
                    </button>
                </div>
            `).join('');

            // Render resting doctors
            const restingContainer = document.getElementById('restingDoctors');
            if (restingDoctors.length === 0) {
                restingContainer.innerHTML = '<div class="empty-state">No doctors on break</div>';
            } else {
                restingContainer.innerHTML = restingDoctors.map(doctor => `
                    <div class="resting-item">
                        <span>${doctor.name}</span> · ${doctor.department}
                    </div>
                `).join('');
            }
        }

        // Handle break request with confirmation
        window.handleBreakRequest = function(doctorId) {
            const doctor = activeDoctors.find(d => d.id === doctorId);
            if (!doctor || doctor.baseStress <= 80) return;

            // Find the button and update its state
            const card = document.querySelector(`[data-id="${doctorId}"]`);
            const button = card?.querySelector('.break-btn');
            
            if (button) {
                button.textContent = 'Confirming coverage...';
                button.classList.add('confirming');
                button.disabled = true;
            }

            // Simulate confirmation delay
            setTimeout(() => {
                // Move doctor to resting list
                const doctorIndex = activeDoctors.findIndex(d => d.id === doctorId);
                if (doctorIndex !== -1) {
                    const [movedDoctor] = activeDoctors.splice(doctorIndex, 1);
                    restingDoctors.push(movedDoctor);
                    
                    // Clear stress history for this doctor
                    stressHistory.delete(doctorId);
                    
                    // Force an immediate UI update
                    lastUIUpdate = 0;
                    renderDashboard();
                }
            }, 1500);
        };

        // Initialize the dashboard
        function initDashboard() {
            // Initial render
            renderDashboard();

            // Start the heartbeat (update stress every 500ms)
            setInterval(() => {
                updateStressScores();
                renderDashboard(); // This will throttle to every 3 seconds
            }, 500);
        }

        // Start when page loads
        initDashboard();
 