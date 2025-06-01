// Import Firebase configuration
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, onAuthStateChanged, updatePassword, updateEmail } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js";

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDxXxXxXxXxXxXxXxXxXxXxXxXxXxXxXx",
    authDomain: "your-project.firebaseapp.com",
    projectId: "your-project",
    storageBucket: "your-project.appspot.com",
    messagingSenderId: "your-messaging-sender-id",
    appId: "your-app-id"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// DOM Elements
const profileImage = document.getElementById('profileImage');
const changeImageBtn = document.getElementById('changeImageBtn');
const fullNameInput = document.getElementById('fullName');
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');
const currentPasswordInput = document.getElementById('currentPassword');
const newPasswordInput = document.getElementById('newPassword');
const confirmPasswordInput = document.getElementById('confirmPassword');
const togglePasswordBtns = document.querySelectorAll('.toggle-password');
const saveProfileBtn = document.getElementById('saveProfile');
const saveSecurityBtn = document.getElementById('saveSecurity');
const notificationToggles = document.querySelectorAll('.switch input');
const operatingHoursInputs = document.querySelectorAll('input[type="time"]');
const backupFrequencySelect = document.getElementById('backupFrequency');
const maintenanceModeToggle = document.querySelector('#maintenanceMode + .slider');
const loadingScreen = document.getElementById('loadingScreen');
const updatePasswordBtn = document.querySelector('.security-settings .save-btn');
const profileSaveBtn = document.querySelector('.profile-form .save-btn');
const systemSaveBtn = document.querySelector('.system-settings .save-btn');

// Check authentication state
onAuthStateChanged(auth, (user) => {
    if (user) {
        loadUserSettings(user);
    } else {
        window.location.href = 'index.html';
    }
});

// Load user settings
async function loadUserSettings(user) {
    try {
        const userDoc = await getDoc(doc(db, 'admins', user.uid));
        if (userDoc.exists()) {
            const userData = userDoc.data();
            
            // Set profile data
            fullNameInput.value = userData.fullName || '';
            emailInput.value = user.email || '';
            phoneInput.value = userData.phone || '';
            
            // Set profile image
            if (userData.profileImage) {
                profileImage.src = userData.profileImage;
            }

            // Set notification settings
            if (userData.notifications) {
                Object.keys(userData.notifications).forEach(key => {
                    const toggle = document.querySelector(`#${key}`);
                    if (toggle) {
                        toggle.checked = userData.notifications[key];
                    }
                });
            }

            // Set operating hours
            if (userData.operatingHours) {
                document.getElementById('openingTime').value = userData.operatingHours.opening || '08:00';
                document.getElementById('closingTime').value = userData.operatingHours.closing || '17:00';
            }

            // Set backup frequency
            if (userData.backupFrequency) {
                backupFrequencySelect.value = userData.backupFrequency;
            }

            // Set maintenance mode
            if (userData.maintenanceMode !== undefined) {
                document.getElementById('maintenanceMode').checked = userData.maintenanceMode;
            }
        }
    } catch (error) {
        console.error('Error loading settings:', error);
        showError('Failed to load settings. Please try again.');
    } finally {
        loadingScreen.style.display = 'none';
    }
}

// Password visibility toggle functionality
document.querySelectorAll('.password-toggle').forEach(button => {
  button.addEventListener('click', function() {
    const input = this.previousElementSibling;
    const icon = this.querySelector('i');
    
    if (input.type === 'password') {
      input.type = 'text';
      icon.classList.replace('fa-eye-slash', 'fa-eye');
    } else {
      input.type = 'password';
      icon.classList.replace('fa-eye', 'fa-eye-slash');
    }
  });
});

// Handle profile image change
changeImageBtn.addEventListener('click', () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            try {
                loadingScreen.style.display = 'flex';
                const storageRef = ref(storage, `admin-profiles/${auth.currentUser.uid}`);
                await uploadBytes(storageRef, file);
                const downloadURL = await getDownloadURL(storageRef);
                
                profileImage.src = downloadURL;
                await updateDoc(doc(db, 'admins', auth.currentUser.uid), {
                    profileImage: downloadURL
                });
                
                showSuccess('Profile image updated successfully');
            } catch (error) {
                console.error('Error uploading image:', error);
                showError('Failed to update profile image');
            } finally {
                loadingScreen.style.display = 'none';
            }
        }
    };
    
    input.click();
});

// Save profile settings
saveProfileBtn.addEventListener('click', async () => {
    try {
        loadingScreen.style.display = 'flex';
        const user = auth.currentUser;
        
        // Update email if changed
        if (emailInput.value !== user.email) {
            await updateEmail(user, emailInput.value);
        }
        
        // Update profile data
        await updateDoc(doc(db, 'admins', user.uid), {
            fullName: fullNameInput.value,
            phone: phoneInput.value
        });
        
        showSuccess('Profile updated successfully');
    } catch (error) {
        console.error('Error updating profile:', error);
        showError('Failed to update profile');
    } finally {
        loadingScreen.style.display = 'none';
    }
});

// Save security settings
saveSecurityBtn.addEventListener('click', async () => {
    try {
        if (newPasswordInput.value !== confirmPasswordInput.value) {
            showError('New passwords do not match');
            return;
        }
        
        loadingScreen.style.display = 'flex';
        const user = auth.currentUser;
        
        // Update password
        await updatePassword(user, newPasswordInput.value);
        
        // Clear password fields
        currentPasswordInput.value = '';
        newPasswordInput.value = '';
        confirmPasswordInput.value = '';
        
        showSuccess('Password updated successfully');
    } catch (error) {
        console.error('Error updating password:', error);
        showError('Failed to update password');
    } finally {
        loadingScreen.style.display = 'none';
    }
});

// Save notification settings
notificationToggles.forEach(toggle => {
    toggle.addEventListener('change', async () => {
        try {
            const user = auth.currentUser;
            const notifications = {};
            notificationToggles.forEach(t => {
                notifications[t.id] = t.checked;
            });
            
            await updateDoc(doc(db, 'admins', user.uid), {
                notifications
            });
            
            showSuccess('Notification settings updated');
        } catch (error) {
            console.error('Error updating notifications:', error);
            showError('Failed to update notification settings');
        }
    });
});

// Save system settings
const saveSystemSettings = async () => {
    try {
        const user = auth.currentUser;
        const operatingHours = {
            opening: document.getElementById('openingTime').value,
            closing: document.getElementById('closingTime').value
        };
        
        await updateDoc(doc(db, 'admins', user.uid), {
            operatingHours,
            backupFrequency: backupFrequencySelect.value,
            maintenanceMode: document.getElementById('maintenanceMode').checked
        });
        
        showSuccess('System settings updated');
    } catch (error) {
        console.error('Error updating system settings:', error);
        showError('Failed to update system settings');
    }
};

// Add event listeners for system settings
document.getElementById('openingTime').addEventListener('change', saveSystemSettings);
document.getElementById('closingTime').addEventListener('change', saveSystemSettings);
backupFrequencySelect.addEventListener('change', saveSystemSettings);
document.getElementById('maintenanceMode').addEventListener('change', saveSystemSettings);

// Utility functions
function showSuccess(message) {
    // Implement your success notification here
    alert(message); // Replace with your preferred notification system
}

function showError(message) {
    // Implement your error notification here
    alert(message); // Replace with your preferred notification system
}

// Password validation
function validatePassword(password) {
    const minLength = 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return {
        isValid: password.length >= minLength && hasUpperCase && hasLowerCase && hasNumbers && hasSpecialChar,
        errors: {
            length: password.length < minLength,
            upperCase: !hasUpperCase,
            lowerCase: !hasLowerCase,
            numbers: !hasNumbers,
            specialChar: !hasSpecialChar
        }
    };
}

// Update password handler
updatePasswordBtn.addEventListener('click', async () => {
    const currentPassword = currentPasswordInput.value;
    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    // Validate current password
    if (!currentPassword) {
        showMessage('Please enter your current password', 'error');
        return;
    }

    // Validate new password
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.isValid) {
        showMessage('New password does not meet requirements', 'error');
        return;
    }

    // Check if passwords match
    if (newPassword !== confirmPassword) {
        showMessage('New passwords do not match', 'error');
        return;
    }

    try {
        // Here you would typically make an API call to update the password
        // For now, we'll just show a success message
        showMessage('Password updated successfully', 'success');
        
        // Clear password fields
        currentPasswordInput.value = '';
        newPasswordInput.value = '';
        confirmPasswordInput.value = '';
    } catch (error) {
        showMessage('Failed to update password. Please try again.', 'error');
    }
});

// Profile update handler
profileSaveBtn.addEventListener('click', () => {
    const name = document.getElementById('adminName').value;
    const email = document.getElementById('adminEmail').value;
    const phone = document.getElementById('adminPhone').value;

    if (!name || !email || !phone) {
        showMessage('Please fill in all profile fields', 'error');
        return;
    }

    // Here you would typically make an API call to update the profile
    showMessage('Profile updated successfully', 'success');
});

// System settings update handler
systemSaveBtn.addEventListener('click', () => {
    const startTime = document.getElementById('operatingHoursStart').value;
    const endTime = document.getElementById('operatingHoursEnd').value;
    const maintenanceMode = document.getElementById('maintenanceMode').checked;
    const backupFrequency = document.getElementById('backupFrequency').value;

    if (!startTime || !endTime) {
        showMessage('Please set operating hours', 'error');
        return;
    }

    // Here you would typically make an API call to update system settings
    showMessage('System settings updated successfully', 'success');
});

// Message display function
function showMessage(message, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        ${message}
    `;

    document.body.appendChild(messageDiv);

    // Remove message after 3 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 3000);
}

// Initialize loading screen
window.addEventListener('load', () => {
    const loadingScreen = document.querySelector('.loading-screen');
    if (loadingScreen) {
        loadingScreen.style.display = 'none';
    }
});
