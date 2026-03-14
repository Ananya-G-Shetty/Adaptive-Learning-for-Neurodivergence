from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime
import os
import fitz

def extract_text_from_pdf(pdf_path):
    text = ""                      # create variable first
    doc = fitz.open(pdf_path)

    for page in doc:
        text += page.get_text("text") + "\n\n"

    doc.close()

    print("Extracted text:", text[:500])   # print AFTER extraction
    return text

app = Flask(__name__)
UPLOAD_FOLDER = 'uploads'
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['SECRET_KEY'] = 'your-secret-key-change-in-production'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///adaptive_learning.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# Database Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    preferences = db.relationship('UserPreference', backref='user', uselist=False, cascade='all, delete-orphan')
    progress = db.relationship('LearningProgress', backref='user', lazy=True, cascade='all, delete-orphan')

class UserPreference(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    
    # Cognitive Profile
    profile_type = db.Column(db.String(50), default='standard')  # dyslexia, adhd, standard, custom
    
    # Text Settings
    font_family = db.Column(db.String(50), default='OpenDyslexic')
    font_size = db.Column(db.Integer, default=18)
    line_height = db.Column(db.Float, default=1.8)
    letter_spacing = db.Column(db.Float, default=0.05)
    word_spacing = db.Column(db.Float, default=0.2)
    
    # Color Settings
    background_color = db.Column(db.String(20), default='#fdf6e3')  # Cream/warm background
    text_color = db.Column(db.String(20), default='#333333')
    highlight_color = db.Column(db.String(20), default='#ffeb3b')
    theme_mode = db.Column(db.String(20), default='warm')  # warm, cool, dark, high-contrast
    
    # Reading Settings
    reading_speed = db.Column(db.Integer, default=200)  # words per minute
    chunk_size = db.Column(db.Integer, default=3)  # sentences per chunk
    show_reading_guide = db.Column(db.Boolean, default=True)
    auto_scroll = db.Column(db.Boolean, default=False)
    
    # ADHD-specific Settings
    focus_mode = db.Column(db.Boolean, default=False)
    reduce_animations = db.Column(db.Boolean, default=True)
    show_progress_bar = db.Column(db.Boolean, default=True)
    break_reminders = db.Column(db.Boolean, default=True)
    break_interval = db.Column(db.Integer, default=25)  # minutes
    
    # Accessibility
    text_to_speech = db.Column(db.Boolean, default=False)
    dyslexia_ruler = db.Column(db.Boolean, default=True)
    syllable_highlighting = db.Column(db.Boolean, default=False)

class LearningContent(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    original_content = db.Column(db.Text, nullable=False)
    simplified_content = db.Column(db.Text)
    category = db.Column(db.String(100))
    difficulty_level = db.Column(db.Integer, default=1)  # 1-5
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class LearningProgress(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    content_id = db.Column(db.Integer, db.ForeignKey('learning_content.id'), nullable=False)
    completion_percentage = db.Column(db.Float, default=0)
    time_spent = db.Column(db.Integer, default=0)  # seconds
    last_position = db.Column(db.Integer, default=0)
    completed = db.Column(db.Boolean, default=False)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# Routes
@app.route('/')
def index():
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    return render_template('index.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        data = request.get_json() if request.is_json else request.form
        
        username = data.get('username')
        email = data.get('email')
        password = data.get('password')
        profile_type = data.get('profile_type', 'standard')
        
        if User.query.filter_by(username=username).first():
            return jsonify({'success': False, 'message': 'Username already exists'}), 400
        
        if User.query.filter_by(email=email).first():
            return jsonify({'success': False, 'message': 'Email already exists'}), 400
        
        user = User(
            username=username,
            email=email,
            password_hash=generate_password_hash(password)
        )
        db.session.add(user)
        db.session.flush()
        
        # Create default preferences based on profile type
        preferences = create_default_preferences(user.id, profile_type)
        db.session.add(preferences)
        db.session.commit()
        
        session['user_id'] = user.id
        return jsonify({'success': True, 'redirect': url_for('dashboard')})
    
    return render_template('register.html')


@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        data = request.get_json() if request.is_json else request.form
        
        username = data.get('username')
        password = data.get('password')
        
        user = User.query.filter_by(username=username).first()
        
        if user and check_password_hash(user.password_hash, password):
            session['user_id'] = user.id
            return jsonify({'success': True, 'redirect': url_for('dashboard')})
        
        return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
    
    return render_template('login.html')

@app.route('/logout')
def logout():
    session.pop('user_id', None)
    return redirect(url_for('index'))

@app.route('/upload', methods=['POST'])
def upload_file():

    file = request.files.get('file')

    if file and file.filename != "":

        filepath = os.path.join(app.config['UPLOAD_FOLDER'], file.filename)
        file.save(filepath)

        text = extract_text_from_pdf(filepath)

        # default preferences matching your app structure
        preferences = {
            "font_size": 18,
            "line_height": 1.6,
            "letter_spacing": 0.5,
            "theme": "light",
            "font_family": "Arial",
            "reading_ruler": False,
            "focus_mode": False
        }

        return render_template("reader.html", content=text)

    return "No file uploaded"

@app.route('/dashboard')
def dashboard():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    user = User.query.get(session['user_id'])
    contents = LearningContent.query.all()
    
    # Get user progress for each content
    progress_data = {}
    for content in contents:
        progress = LearningProgress.query.filter_by(
            user_id=user.id, 
            content_id=content.id
        ).first()
        progress_data[content.id] = progress.completion_percentage if progress else 0
    
    return render_template('dashboard.html', user=user, contents=contents, progress=progress_data)

@app.route('/learn/<int:content_id>')
def learn(content_id):
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    user = User.query.get(session['user_id'])
    content = LearningContent.query.get_or_404(content_id)
    preferences = user.preferences
    
    # Get or create progress
    progress = LearningProgress.query.filter_by(
        user_id=user.id, 
        content_id=content_id
    ).first()
    
    if not progress:
        progress = LearningProgress(user_id=user.id, content_id=content_id)
        db.session.add(progress)
        db.session.commit()
    
    return render_template('learn.html', 
                         user=user, 
                         content=content, 
                         preferences=preferences,
                         progress=progress)

@app.route('/settings')
def settings():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    
    user = User.query.get(session['user_id'])
    return render_template('settings.html', user=user, preferences=user.preferences)

@app.route('/api/preferences', methods=['GET', 'POST'])
def api_preferences():
    if 'user_id' not in session:
        return jsonify({'error': 'Not authenticated'}), 401
    
    user = User.query.get(session['user_id'])
    preferences = user.preferences
    
    if request.method == 'GET':
        return jsonify({
            'profile_type': preferences.profile_type,
            'font_family': preferences.font_family,
            'font_size': preferences.font_size,
            'line_height': preferences.line_height,
            'letter_spacing': preferences.letter_spacing,
            'word_spacing': preferences.word_spacing,
            'background_color': preferences.background_color,
            'text_color': preferences.text_color,
            'highlight_color': preferences.highlight_color,
            'theme_mode': preferences.theme_mode,
            'reading_speed': preferences.reading_speed,
            'chunk_size': preferences.chunk_size,
            'show_reading_guide': preferences.show_reading_guide,
            'auto_scroll': preferences.auto_scroll,
            'focus_mode': preferences.focus_mode,
            'reduce_animations': preferences.reduce_animations,
            'show_progress_bar': preferences.show_progress_bar,
            'break_reminders': preferences.break_reminders,
            'break_interval': preferences.break_interval,
            'text_to_speech': preferences.text_to_speech,
            'dyslexia_ruler': preferences.dyslexia_ruler,
            'syllable_highlighting': preferences.syllable_highlighting
        })
    
    if request.method == 'POST':
        data = request.get_json()
        
        for key, value in data.items():
            if hasattr(preferences, key):
                setattr(preferences, key, value)
        
        db.session.commit()
        return jsonify({'success': True, 'message': 'Preferences updated'})

@app.route('/api/progress', methods=['POST'])
def api_progress():
    if 'user_id' not in session:
        return jsonify({'error': 'Not authenticated'}), 401
    
    data = request.get_json()
    content_id = data.get('content_id')
    completion = data.get('completion_percentage', 0)
    time_spent = data.get('time_spent', 0)
    position = data.get('last_position', 0)
    
    progress = LearningProgress.query.filter_by(
        user_id=session['user_id'],
        content_id=content_id
    ).first()
    
    if progress:
        progress.completion_percentage = completion
        progress.time_spent += time_spent
        progress.last_position = position
        progress.completed = completion >= 100
    else:
        progress = LearningProgress(
            user_id=session['user_id'],
            content_id=content_id,
            completion_percentage=completion,
            time_spent=time_spent,
            last_position=position
        )
        db.session.add(progress)
    
    db.session.commit()
    return jsonify({'success': True})

@app.route('/api/simplify', methods=['POST'])
def api_simplify():
    """Simplify text content for better comprehension"""
    data = request.get_json()
    text = data.get('text', '')
    
    # Simple text simplification logic
    # In production, you'd use an AI/NLP service
    simplified = simplify_text(text)
    
    return jsonify({'simplified': simplified})

def simplify_text(text):
    """Basic text simplification - breaks into smaller sentences and chunks"""
    import re
    
    # Break long sentences
    sentences = re.split(r'(?<=[.!?])\s+', text)
    simplified_sentences = []
    
    for sentence in sentences:
        # Add line break after every sentence for easier reading
        simplified_sentences.append(sentence.strip())
    
    return '\n\n'.join(simplified_sentences)

def create_default_preferences(user_id, profile_type):
    """Create default preferences based on cognitive profile"""
    
    if profile_type == 'dyslexia':
        return UserPreference(
            user_id=user_id,
            profile_type='dyslexia',
            font_family='OpenDyslexic',
            font_size=20,
            line_height=2.0,
            letter_spacing=0.12,
            word_spacing=0.3,
            background_color='#fdf6e3',
            text_color='#333333',
            theme_mode='warm',
            chunk_size=2,
            show_reading_guide=True,
            dyslexia_ruler=True,
            syllable_highlighting=True
        )
    
    elif profile_type == 'adhd':
        return UserPreference(
            user_id=user_id,
            profile_type='adhd',
            font_family='Arial',
            font_size=18,
            line_height=1.8,
            letter_spacing=0.05,
            background_color='#f5f5f5',
            text_color='#333333',
            theme_mode='cool',
            focus_mode=True,
            reduce_animations=True,
            show_progress_bar=True,
            break_reminders=True,
            break_interval=15,
            chunk_size=2
        )
    
    else:  # standard
        return UserPreference(
            user_id=user_id,
            profile_type='standard'
        )

def seed_content():
    """Add sample learning content"""
    if LearningContent.query.count() == 0:
        contents = [
            LearningContent(
                title="Introduction to Photosynthesis",
                category="Biology",
                difficulty_level=2,
                original_content="""Photosynthesis is a process used by plants and other organisms to convert light energy into chemical energy that, through cellular respiration, can later be released to fuel the organism's activities. This chemical energy is stored in carbohydrate molecules, such as sugars and starches, which are synthesized from carbon dioxide and water. In most cases, oxygen is released as a waste product. Most plants, algae, and cyanobacteria perform photosynthesis; such organisms are called photoautotrophs.

Photosynthesis is largely responsible for producing and maintaining the oxygen content of the Earth's atmosphere, and supplies most of the energy necessary for life on Earth. The process occurs in two stages: the light-dependent reactions and the light-independent reactions (Calvin cycle).

During the light-dependent reactions, chlorophyll absorbs energy from sunlight and converts it into chemical energy. Water molecules are split, releasing oxygen as a byproduct. The energy captured is used to produce ATP and NADPH.

In the Calvin cycle, the ATP and NADPH produced in the light reactions are used to fix carbon dioxide into organic molecules like glucose. This process doesn't require light directly but depends on the products of the light reactions.""",
                simplified_content="""Photosynthesis is how plants make food.

Plants use sunlight to turn water and air into sugar.

This sugar gives plants energy to grow.

When plants do this, they release oxygen into the air.

We breathe this oxygen!

The process has two main parts:

Part 1: Light Reactions
- Plants capture sunlight energy
- Water is split apart
- Oxygen is released

Part 2: Calvin Cycle
- Plants use the captured energy
- Carbon dioxide from air is used
- Sugar is made for the plant"""
            ),
            LearningContent(
                title="The Water Cycle",
                category="Earth Science",
                difficulty_level=1,
                original_content="""The water cycle, also known as the hydrological cycle, describes the continuous movement of water on, above, and below the surface of the Earth. The mass of water on Earth remains fairly constant over time but the partitioning of the water into the major reservoirs of ice, fresh water, saline water, and atmospheric water is variable depending on a wide range of climatic variables.

The water moves from one reservoir to another, such as from river to ocean, or from the ocean to the atmosphere, by the physical processes of evaporation, condensation, precipitation, infiltration, surface runoff, and subsurface flow. In doing so, the water goes through different forms: liquid, solid (ice), and vapor.

The water cycle involves the exchange of energy, which leads to temperature changes. When water evaporates, it takes up energy from its surroundings and cools the environment. When it condenses, it releases energy and warms the environment. These heat exchanges influence climate.""",
                simplified_content="""The water cycle is water's journey around Earth.

Water keeps moving in a big circle.

Here's how it works:

Step 1: Evaporation
- The sun heats water in oceans and lakes
- Water turns into invisible vapor
- It rises up into the sky

Step 2: Condensation
- Water vapor cools down high in the sky
- It turns into tiny water drops
- These drops form clouds

Step 3: Precipitation
- Water drops in clouds get heavy
- They fall as rain or snow
- Water returns to Earth

Step 4: Collection
- Water flows into rivers and oceans
- Some soaks into the ground
- The cycle starts again!"""
            ),
            LearningContent(
                title="Basic Mathematics: Fractions",
                category="Mathematics",
                difficulty_level=1,
                original_content="""A fraction represents a part of a whole or, more generally, any number of equal parts. When spoken in everyday English, a fraction describes how many parts of a certain size there are, for example, one-half, eight-fifths, three-quarters. A common, vulgar, or simple fraction consists of a numerator displayed above a line, and a non-zero denominator, displayed below that line.

The numerator represents a number of equal parts, and the denominator indicates how many of those parts make up a unit or a whole. For example, in the fraction 3/4, the numerator 3 indicates that the fraction represents 3 equal parts, and the denominator 4 indicates that 4 parts make up a whole.

Fractions can be equivalent, meaning they represent the same value. For instance, 1/2 is equivalent to 2/4, 3/6, and 50/100. To find equivalent fractions, multiply or divide both the numerator and denominator by the same non-zero number.""",
                simplified_content="""Fractions show parts of a whole thing.

Think of a pizza!

If you cut a pizza into 4 equal slices:
- Each slice is 1/4 of the pizza
- Two slices is 2/4 (or half)
- Three slices is 3/4

The top number (numerator):
- Shows how many pieces you have

The bottom number (denominator):
- Shows total pieces in the whole thing

Example: 3/4 means:
- You have 3 pieces
- The whole was cut into 4 pieces

Equal fractions look different but are the same:
- 1/2 = 2/4 = 4/8
- They all mean half!"""
            )
        ]
        
        for content in contents:
            db.session.add(content)
        
        db.session.commit()
        print("Sample content added!")

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        seed_content()
    app.run(debug=True, port=5000)
