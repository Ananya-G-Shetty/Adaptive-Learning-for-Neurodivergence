===============================================
NeuroLearn - Adaptive Learning Interface
===============================================

A personalized learning interface that dynamically adapts educational content 
for students with neurodivergent conditions like Dyslexia and ADHD.

FEATURES
--------
- User authentication and profile management
- Personalized learning profiles (Dyslexia Support, ADHD Focus, Custom)
- Adaptive typography (OpenDyslexic font, adjustable spacing, sizes)
- Multiple color themes (Warm, Cool, Dark, High Contrast)
- Content chunking for easier comprehension
- Reading ruler/guide for line tracking
- Text-to-Speech support
- Focus mode with break reminders
- Progress tracking
- Simplified content mode

PROJECT STRUCTURE
-----------------
flask_adaptive_learning/
|-- app.py                      # Main Flask application
|-- requirements.txt            # Python dependencies
|-- templates/
|   |-- base.html              # Base template
|   |-- index.html             # Landing page
|   |-- login.html             # Login page
|   |-- register.html          # Registration page
|   |-- dashboard.html         # User dashboard
|   |-- learn.html             # Learning interface
|   |-- settings.html          # User settings
|-- static/
    |-- css/
    |   |-- styles.css         # Main stylesheet
    |-- js/
        |-- main.js            # Main JavaScript
        |-- learn.js           # Learning page JS
        |-- settings.js        # Settings page JS

INSTALLATION & SETUP
--------------------

1. Make sure you have Python 3.8+ installed

2. Navigate to the project folder:
   cd flask_adaptive_learning

3. Create a virtual environment (recommended):
   python -m venv venv
   
   On Windows:
   venv\Scripts\activate
   
   On Mac/Linux:
   source venv/bin/activate

4. Install dependencies:
   pip install -r requirements.txt

5. Run the application:
   python app.py

6. Open your browser and go to:
   http://localhost:5000

DATABASE
--------
The application uses SQLite for data storage. The database file 
(adaptive_learning.db) is created automatically when you first run 
the application.

Database tables:
- User: Stores user account information
- UserPreference: Stores personalized learning settings
- LearningContent: Stores educational content
- LearningProgress: Tracks user progress

USAGE GUIDE
-----------

1. REGISTRATION
   - Go to http://localhost:5000
   - Click "Get Started" or "Sign up free"
   - Choose a learning profile:
     * Dyslexia Support - Optimized fonts and visual aids
     * ADHD Focus - Focus mode with break reminders
     * Standard - Default settings you can customize

2. DASHBOARD
   - View available learning content
   - See your progress on each lesson
   - Access settings to customize your experience

3. LEARNING INTERFACE
   - Content is presented in digestible chunks
   - Use the control panel (right side) to adjust:
     * Text size, line height, letter spacing
     * Color theme
     * Reading guide on/off
     * Focus mode
     * Text-to-Speech
   - Navigate with Previous/Next buttons or arrow keys
   - Progress is automatically saved

4. SETTINGS PAGE
   - Full control over all preferences
   - Typography settings with live preview
   - Color and theme customization
   - Reading experience controls
   - Focus and attention settings

API ENDPOINTS
-------------
- GET/POST /api/preferences - Get/update user preferences
- POST /api/progress - Save learning progress
- POST /api/simplify - Simplify text content

CUSTOMIZATION
-------------

Adding New Content:
Edit app.py and add new LearningContent entries in the seed_content() function.

Modifying Themes:
Edit static/css/styles.css and look for the "Theme Variables" section.

Adding New Fonts:
1. Add the font to templates/base.html (Google Fonts link)
2. Add the option to templates/settings.html font_family select
3. Update the font-family fallbacks in CSS

TROUBLESHOOTING
---------------

Database Issues:
- Delete adaptive_learning.db file and restart the app to reset

Port Already in Use:
- Change the port in app.py: app.run(debug=True, port=5001)

Static Files Not Loading:
- Make sure the static folder structure is correct
- Check browser console for 404 errors

LICENSE
-------
This project is created for educational purposes.

CREDITS
-------
- OpenDyslexic Font: https://opendyslexic.org/
- Lexend Font: Google Fonts
- Icons: Custom SVG
