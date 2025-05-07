function togglePasswordVisibility() {
  const passwordField = document.getElementById("password-field");
  const icon = document.getElementById("toggle-icon");

  if (passwordField.textContent === "********") {
    passwordField.textContent = "MySecret123!";
    icon.classList.remove("fa-eye");
    icon.classList.add("fa-eye-slash");
  } else {
    passwordField.textContent = "********";
    icon.classList.remove("fa-eye-slash");
    icon.classList.add("fa-eye");
  }
}
