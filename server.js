import { MongoClient, ServerApiVersion, ObjectId } from 'mongodb';
import express from 'express';
import bodyParser from 'body-parser';
import fileUpload from 'express-fileupload';
import { v4 as uuid } from 'uuid';
import session from 'express-session';

export class Database{

    // MongoDB database and client
    #database;
    #client;

    constructor(userName, password, databaseName, url){

        // encode username and password
        const encodedUsername = encodeURIComponent(userName);
        const encodedPassword = encodeURIComponent(password);

        // build atlas URI from connection details
         const connectionURI =url

        // create client
        this.#client = new MongoClient(connectionURI, {
            serverApi: {
                version: ServerApiVersion.v1,
                strict: false,
                deprecationErrors: true,
            }
        });

        this.#database = this.#client.db(databaseName);
}

async connect() {
    await this.#client.connect();

    // prevent no duplicates in the users collection
    const collection = this.#database.collection('users');
    await collection.createIndex({ email: 1 }, { unique: true });
}

// find login users
async find_login_users(email) {

    // get and return the users from the users collection
    const collection = this.#database.collection('users');
    const query = { email: email };

    const user = await collection.findOne(query);
    return user;
}

// add new user
async add_user(new_user) {

    const collection = this.#database.collection('users');
    const result = await collection.insertOne(new_user); // insert new user

    // return id of new user
    return result.insertedId;
}

// update user profile
async update_profile(userId, profile) {
    const collection = this.#database.collection('users');

    // find user and update thier details
    const query = { _id: new ObjectId(userId) };
    const updateDoc = {$set: { profile, complete_profile: true }};

    // update the detais and return
    const result = await collection.updateOne(query, updateDoc);
    return result;
}

// get all communities in the colelction
async get_communities() {
    const collection = this.#database.collection('communities');

    // store the result in array
    const query = {};
    const communities = await collection.find(query).toArray();

    return communities;
}

async addCommunity(name, category, description,  programme, bannerImage) {
        const collection = this.#database.collection('communities');

        const newCommunity = {
            name,
            category,
            description,
            programme,
            bannerImage,
            createdAt: new Date()
        };

        const result = await collection.insertOne(newCommunity);
        return result.insertedId;
}

async addPost(post) {
    const result = await this.#database.collection('posts').insertOne(post);
    return { ...post, _id: result.insertedId };
}

async getPosts() {
    return this.#database.collection('posts').find().sort({ _id: -1 }).toArray();
}


async close() {
    await this.#client.close();
}

}


const db = new Database(
    process.env.MONGODB_USERNAME,
    process.env.MONGODB_PASSWORD,
    process.env.MONGODB_DATABASE ?? 'fl1nk',
    process.env.MONGODB_URI
);

await db.connect();

const app = express();

app.use('/M01041173/uploads', express.static('uploads', {
    setHeaders(response) {
        response.setHeader('X-Content-Type-Options', 'nosniff');
    }
}));

app.use(express.static('public'));
app.use(bodyParser.json());

app.use(session({
    name: 'fl1nk.sid',
    secret: uuid() + uuid() + uuid(),
    resave: false,
    saveUninitialized: false
}));

const upload = fileUpload({
    createParentPath: true,
    limits: { fileSize: 20 * 1024 * 1024, files: 1 }
});

const uploadedFiles = new Map();

const extensions = new Map([
    ['image/jpeg', 'jpg'],
    ['image/png', 'png'],
    ['image/webp', 'webp'],
    ['video/mp4', 'mp4'],
    ['video/webm', 'webm']
]);

app.post('/M01041173/upload', upload, async (request, response) => {
    const file = request.files?.media;

    if (!file || file.truncated) {
        return response.status(400).json({ error: 'Choose a file under 20 MB.' });
    }

    const extension = extensions.get(file.mimetype);

    if (!extension) {
        return response.status(415).json({ error: 'Choose a supported photo or video.' });
    }

    const filename = `${uuid()}.${extension}`;
    const url = `/M01041173/uploads/${filename}`;

    await file.mv(`uploads/${filename}`);

    uploadedFiles.set(url, {
        url,
        kind: file.mimetype.startsWith('image/') ? 'image' : 'video'
    });

    response.status(201).json({ url });
});

app.post('/M01041173/contents', async (request, response) => {
    const data = request.body;

    if (typeof data?.question !== 'string' || !data.question.trim()) {
        return response.status(400).json({ error: 'Please enter a question.' });
    }

    const post = {
        community: data.community,
        question: data.question.trim(),
        description: data.description
    };

    if (data.link) {
        const url = URL.parse(data.link);

        if (!url || !['http:', 'https:'].includes(url.protocol)) {
            return response.status(400).json({ error: 'Enter a full HTTP or HTTPS link.' });
        }

        post.link = url.href;
    }

    if (data.mediaUrl) {
        const media = uploadedFiles.get(data.mediaUrl);

        if (!media) {
            return response.status(400).json({ error: 'Upload the attachment first.' });
        }

        post.media = media;
    }

    const savedPost = await db.addPost(post);
    response.status(201).json(savedPost);
});

app.get('/M01041173/contents', async (request, response) => {
    response.json(await db.getPosts());
});

app.post('/M01041173/users', async (request, response) => {
    const { name, username, email, password, dob, phone, profileImageUrl } = request.body ?? {};

    // Make sure all five fields contain text.
    for (const value of [name, username, email, password, dob, phone]) {
        if (typeof value !== 'string') {
            return response.status(400).json({ error: 'Complete all registration fields.' });
        }
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.replace(/\s/g, '');

    const cleanUsername = username.trim();

    if (!/^[a-zA-Z0-9_]{3,10}$/.test(cleanUsername)) {
        return response.status(400).json({ error: 'Enter a valid username.' });
    }

    let savedProfileImageUrl = '/images/default_pic.png';

    if (profileImageUrl) {
        const image = uploadedFiles.get(profileImageUrl);

        if (image?.kind !== 'image') {
            return response.status(400).json({ error: 'Upload a valid profile picture.' });
        }

        savedProfileImageUrl = image.url;
    }

    if (!/^[a-zA-Z\s'-]+$/.test(cleanName)) {
        return response.status(400).json({ error: 'Enter a valid full name.' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return response.status(400).json({ error: 'Enter a valid email address.' });
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{6,}$/.test(password)) {
        return response.status(400).json({
            error: 'Use at least 6 characters, including an uppercase letter, a lowercase letter, and a number.'
        });
    }

    if (!/^\+9715\d{8}$/.test(cleanPhone)) {
        return response.status(400).json({ error: 'Enter a valid UAE mobile number.' });
    }

    const birthDate = new Date(dob).toJSON();

    if (birthDate?.slice(0, 10) !== dob) {
        return response.status(400).json({ error: 'Enter a valid date of birth.' });
    }

    const today = new Date().toISOString().slice(0, 10);

    if (dob >= today) {
        return response.status(400).json({ error: 'Enter a date of birth in the past.' });
    }

    // Save the user after all checks pass.
    try {
        const userId = await db.add_user({
            profileImageUrl: savedProfileImageUrl,
            name: cleanName,
            username: cleanUsername,
            email: cleanEmail,
            password,
            dob,
            phone: cleanPhone,
            profileUpdated: false
        });

        request.session.pendingUserId = userId.toString();
        return response.status(201).json({ message: 'Account created successfully.' });

    } catch (error) {
        if (error.code === 11000) {
            return response.status(409).json({ error: 'This email is already registered.' });
        }

        return response.status(500).json({ error: 'Could not create the account.' });
    }
});

app.post('/M01041173/login', async (request, response) => {
    const { email, password } = request.body ?? {};

    if (typeof email !== 'string') {
        return response.status(400).json({ error: 'Enter your email.' });
    }

    if (typeof password !== 'string') {
        return response.status(400).json({ error: 'Enter your password.' });
    }

    try {
        const user = await db.find_login_users(email.trim().toLowerCase());

        if (user?.password !== password) {
            return response.status(401).json({ error: 'Incorrect email or password.' });
        }

        request.session.regenerate((error) => {
            if (error) {
                return response.status(500).json({ error: 'Could not start the session.' });
            }

            if (user.complete_profile === false) {
                request.session.pendingUserId = user._id.toString();
                return response.json({ needsProfileSetup: true });
            }

            request.session.userId = user._id.toString();
            return response.json({ message: 'Logged in successfully.' });
        });
    } catch {
        return response.status(500).json({ error: 'Could not log in. Please try again.' });
    }
});


app.get('/M01041173/login', (request, response) => {
    response.json({
        loggedIn: Boolean(request.session.userId),
        needsProfileSetup: Boolean(request.session.pendingUserId)
    });
});

app.delete('/M01041173/login', (request, response) => {
    request.session.destroy((error) => {
        if (error) {
            return response.status(500).json({ error: 'Could not log out.' });
        }

        response.clearCookie('fl1nk.sid');
        return response.json({ message: 'Logged out successfully.' });
    });
});

app.post('/M01041173/profile', async (request, response) => {
    const userId = request.session.pendingUserId;

    if (!userId) {
        return response.status(401).json({ error: 'Start with registration.' });
    }

    const { programme, year, campus, interests, about } = request.body ?? {};

    for (const value of [programme, year, campus]) {
        if (typeof value !== 'string' || !value.trim()) {
            return response.status(400).json({ error: 'Choose your programme, year, and campus.' });
        }
    }

    if (!Array.isArray(interests) || !interests.every(value => typeof value === 'string')) {
        return response.status(400).json({ error: 'Choose valid interests.' });
    }

    if (typeof about !== 'string' || about.length > 200) {
        return response.status(400).json({ error: 'Keep your bio within 200 characters.' });
    }

    try {
        const result = await db.update_profile(userId, { programme, year, campus, interests, about });

        if (!result.matchedCount) {
            return response.status(404).json({ error: 'Account not found.' });
        }

        delete request.session.pendingUserId;
        return response.json({ message: 'Profile saved. Please log in.' });
    } catch {
        return response.status(500).json({ error: 'Could not save your profile. Try again.' });
    }
});

app.listen(8080, () => {
    console.log('Express listening on port 8080');
});
