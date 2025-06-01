document.addEventListener('DOMContentLoaded', function() {
    const currentPasswordInput = document.getElementById('currentPassword');
    const newPasswordInput = document.getElementById('newPassword');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const passwordToggles = document.querySelectorAll('.password-toggle');
    const passwordIcons = document.querySelectorAll('.password-toggle i');

    // Password visibility toggle
    passwordToggles.forEach((toggle, index) => {
        toggle.addEventListener('click', function() {
            const input = [currentPasswordInput, newPasswordInput, confirmPasswordInput][index];
            const icon = passwordIcons[index];
            
            if (input.type === 'password') {
                input.type = 'text';
                icon.classList.replace('fa-eye-slash', 'fa-eye');
            } else {
                input.type = 'password';
                icon.classList.replace('fa-eye', 'fa-eye-slash');
            }
        });
    });

    // ... rest of the existing code ...
}); 