document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('documentUploadForm');

  const schoolIdInput = document.getElementById('schoolIdUpload');
  const schoolIdDisplay = document.getElementById('schoolIdDisplay');
  const schoolIdError = document.getElementById('schoolIdError');

  let uploadedFiles = {
    schoolId: null
  };

  function handleFileUpload(input, key, displayElement, errorElement) {
    const file = input.files[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      errorElement.textContent = 'Only PDF files are allowed.';
      errorElement.style.display = 'block';
      return;
    }

    uploadedFiles[key] = file;
    errorElement.style.display = 'none';
    updateDisplay(input, displayElement, file.name, key);
  }

  function updateDisplay(input, displayElement, fileName, key) {
    input.classList.add('hidden');
    displayElement.innerHTML = `
      <div class="file-tag">
        📄 ${fileName}
        <button type="button" class="remove-button" data-key="${key}">✖</button>
      </div>
    `;
  }

  function resetDisplay(input, displayElement) {
    input.value = '';
    input.classList.remove('hidden');
    displayElement.innerHTML = '';
  }

  // Global handler for remove buttons
  document.addEventListener('click', function (e) {
    if (e.target.classList.contains('remove-button')) {
      const key = e.target.getAttribute('data-key');
      uploadedFiles[key] = null;

      if (key === 'schoolId') {
        resetDisplay(schoolIdInput, schoolIdDisplay);
      } 
    }
  });

  // File input listeners
  schoolIdInput.addEventListener('change', () => {
    handleFileUpload(schoolIdInput, 'schoolId', schoolIdDisplay, schoolIdError);
  });

  // Form submission
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    let valid = true;

    if (!uploadedFiles.schoolId) {
      schoolIdError.textContent = 'Please upload a Store Logo.';
      schoolIdError.style.display = 'block';
      valid = false;
    } else {
      schoolIdError.style.display = 'none';
    }

    if (!valid) return;

    // Simulate submission or navigate
    window.location.href = '../VendorProfile/VendorProfile.html';
  });
});
