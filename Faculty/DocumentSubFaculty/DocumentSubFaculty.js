document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('documentUploadForm');

  const schoolIdInput = document.getElementById('schoolIdUpload');
  const schoolIdDisplay = document.getElementById('schoolIdDisplay');
  const schoolIdError = document.getElementById('schoolIdError');

  const corInput = document.getElementById('corUpload');
  const corDisplay = document.getElementById('corDisplay');
  const corError = document.getElementById('corError');

  let uploadedFiles = {
    schoolId: null,
    cor: null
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
      } else if (key === 'cor') {
        resetDisplay(corInput, corDisplay);
      }
    }
  });

  // File input listeners
  schoolIdInput.addEventListener('change', () => {
    handleFileUpload(schoolIdInput, 'schoolId', schoolIdDisplay, schoolIdError);
  });

  corInput.addEventListener('change', () => {
    handleFileUpload(corInput, 'cor', corDisplay, corError);
  });

  // Form submission
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    let valid = true;

    if (!uploadedFiles.schoolId) {
      schoolIdError.textContent = 'Please upload your School ID.';
      schoolIdError.style.display = 'block';
      valid = false;
    } else {
      schoolIdError.style.display = 'none';
    }

    if (!uploadedFiles.cor) {
      corError.textContent = 'Please upload your COR.';
      corError.style.display = 'block';
      valid = false;
    } else {
      corError.style.display = 'none';
    }

    if (!valid) return;

    // Simulate submission or navigate
    window.location.href = '../FacultyProfile/FacultyProfile.html';
  });
});
