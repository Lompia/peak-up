// Mock the window.location
const mockLocation = {
  href: ''
};
Object.defineProperty(window, 'location', {
  value: mockLocation,
  writable: true
});

// Mock the document
document.body.innerHTML = `
  <main class="areyou-container">
    <section class="right-panel">
      <div class="selection-container">
        <div class="button-group">
          <button onclick="location.href='../../Student/StudentSignUp/StudentSignUp.html'" 
                  class="select-button" 
                  type="button">
            Student
          </button>
          <button onclick="location.href='../../Faculty/FacultySignUp/FacultySignUp.html'" 
                  class="select-button" 
                  type="button">
            Faculty Staff
          </button>
        </div>
      </div>
      <div class="back-button-container">
        <a href="../../index.html" class="back-button" id="back-button">
          <i class="fas fa-arrow-left"></i>
          Back to Home
        </a>
      </div>
    </section>
  </main>
`;

// Import the original JavaScript file
require('./AreYou.js');

describe('AreYou Page Tests', () => {
  // Reset window.location before each test
  beforeEach(() => {
    window.location.href = '';
  });

  // Test 1: Back Button Navigation
  test('Back button should navigate to index.html', () => {
    const backButton = document.getElementById('back-button');
    backButton.click();
    expect(window.location.href).toBe('../../index.html');
  });

  // Test 2: Student Button Navigation
  test('Student button should navigate to StudentSignUp page', () => {
    const studentButton = document.querySelector('button[onclick*="StudentSignUp"]');
    studentButton.click();
    expect(window.location.href).toBe('../../Student/StudentSignUp/StudentSignUp.html');
  });

  // Test 3: Faculty Staff Button Navigation
  test('Faculty Staff button should navigate to FacultySignUp page', () => {
    const facultyButton = document.querySelector('button[onclick*="FacultySignUp"]');
    facultyButton.click();
    expect(window.location.href).toBe('../../Faculty/FacultySignUp/FacultySignUp.html');
  });

  // Test 4: Button Styling (Cross-browser)
  test('Buttons should have correct styling classes', () => {
    const buttons = document.querySelectorAll('button');
    buttons.forEach(button => {
      expect(button.classList.contains('select-button')).toBe(true);
    });
  });

  // Test 5: Back Button Styling (Cross-browser)
  test('Back button should have correct styling classes', () => {
    const backButton = document.getElementById('back-button');
    expect(backButton.classList.contains('back-button')).toBe(true);
  });
}); 