// Create and inject the loading screen
function createLoadingScreen() {
    // Create elements
    const loadingScreen = document.createElement("div")
    loadingScreen.className = "loading-screen"
  
    const spinner = document.createElement("div")
    spinner.className = "loading-spinner"
  
    // Append spinner to loading screen
    loadingScreen.appendChild(spinner)
  
    // Append loading screen to body
    document.body.appendChild(loadingScreen)
  
    return loadingScreen
  }
  
  // Remove the loading screen with a fade-out effect
  function removeLoadingScreen(loadingScreen) {
    loadingScreen.classList.add("fade-out")
    setTimeout(() => {
      if (loadingScreen.parentNode) {
        loadingScreen.parentNode.removeChild(loadingScreen)
      }
    }, 300) // Match the transition duration in CSS
  }
  
  // Show loading screen immediately
  const loadingScreen = createLoadingScreen()
  
  // Hide loading screen when page is fully loaded
  window.addEventListener("load", () => {
    removeLoadingScreen(loadingScreen)
  })
  
  // Fallback to hide loading screen if it takes too long
  setTimeout(() => {
    if (document.querySelector(".loading-screen")) {
      removeLoadingScreen(loadingScreen)
    }
  }, 8000) // 8 seconds timeout
  