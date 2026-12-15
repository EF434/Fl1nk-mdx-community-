import { MongoClient, ServerApiVersion, ObjectId } from 'mongodb';
import express from 'express';
import bodyParser from 'body-parser';
import fileUpload from 'express-fileupload';
import { v4 as uuid } from 'uuid';
import expressSession from 'express-session';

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

// get user profile info from database
async get_profile_info(userId) {

    const collection = this.#database.collection('users');
    const user = await collection.findOne({_id: new ObjectId(userId)}); // find the user

    if (user === null) {
        return null;
    }
    
    // return the required fields
    return {
        name: user.name,
        username: user.username,
        profile_image: user.profile_image,
        profile: user.profile
    };
}

// find classmates and display their info
async find_students(userId, query) {

    // get the user info
    const collection = this.#database.collection('users');
    const user = await collection.findOne({_id: new ObjectId(userId)});
    const students = await collection.find(query).toArray();


    if (user === null) {
        return [];
    }

    // find if user follows anyone
    let following = [];

    if (user.following) {
        following = user.following;
    }

    const classmates = [];

    // find and return the required fields
    for (const student of students) {

        const user_id = student._id.toString();
        const is_following = following.includes(user_id);

        classmates.push({
            _id: student._id,
            name: student.name,
            username: student.username,
            profile_image: student.profile_image,
            profile: student.profile,
            following: is_following
        });
    }

    return classmates;
}

// add new user
async add_user(new_user) {

    const collection = this.#database.collection('users');
    const result = await collection.insertOne(new_user); // insert new user

    // return id of new user
    return result.insertedId;
}

//  get the communites and send the required info
async get_communities(userId) {

    const collection = this.#database.collection("communities");
    const communities = await collection.find({}).toArray();

    const result = [];

    for (const community of communities) {

        result.push({
            code: community.code,
            memberCount: community.members.length,
            joined: community.members.includes(userId)
        });
    }

    return result;
}


// join a community
async join_community(code, userId) {

    const collection = this.#database.collection('communities');

    // get the community id and add memeber
    const query = {code: code};
    const update = {$push: {members: userId}};

    return await collection.updateOne(query, update); // update it
}

// leave a community
async leave_community(code, userId) {

    const collection = this.#database.collection('communities');

    // get the community id and remove member
    const query = {code: code};
    const update = {$pull: {members: userId}};

    return await collection.updateOne(query, update);
}

// add a post in collection
async add_post(post) {

    const collection = this.#database.collection('posts');

    // inserting the post
    await collection.insertOne(post);
    return post;
}

// Get the public information of a student
async get_author(userId) {

    const collection = this.#database.collection('users');

    if (!ObjectId.isValid(userId)) {
        return null;
    }

    const user = await collection.findOne({_id: new ObjectId(userId)});

    if (user === null) {
        return null;
    }

    return {
        _id: user._id,
        name: user.name,
        username: user.username,
        profile_image: user.profile_image
    };
}


// Get posts from MongoDB
async getPosts(userId, view, community, studentId, search) {

    const users = this.#database.collection('users');
    const posts = this.#database.collection('posts');

    // Find the logged-in user
    const user = await users.findOne({_id: new ObjectId(userId)});

    if (user === null) {
        return [];
    }

    // Get the list of people the user follows
    let following = [];

    if (user.following) {
        following = user.following;
    }

    const query = {};

    // Get my posts
    if (view === 'mine') {
        query.userId = userId;
    }

    // Get another student's posts
    if (view === 'student') {
        query.userId = studentId;
    }

    // Get posts from people I follow
    if (view === 'following') {
        query.userId = {$in: following};
    }

    // Get community posts
    if (community) {
        query.community = community;
    }

    // Search posts
    if (search) {

        const text = new RegExp(RegExp.escape(search), 'i');

        query.$or = [
            {question: text},
            {description: text}
        ];
    }

    // Get posts starting with the newest
    const result = await posts.find(query).sort({_id: -1}).toArray();

    // Loop through each post
    for (const post of result) {

        // Get post author
        post.author = await this.get_author(post.userId);

        // Check if the post belongs to the logged-in user
        post.mine = post.userId === userId;

        // Check if the user follows the author
        post.following = following.includes(post.userId);

        // Get post creation date
        if (!post.createdAt) {
            post.createdAt = post._id.getTimestamp();
        }

        // Get post likes
        if (!post.likes) {
            post.likes = [];
        }

        post.likeCount = post.likes.length;
        post.liked = post.likes.includes(userId);

        delete post.likes;

        // Get post comments
        if (!post.comments) {
            post.comments = [];
        }

        for (const comment of post.comments) {

            const student = await this.get_author(comment.userId);

            if (student === null) {
                comment.name = 'Former student';
            }
            else {
                comment.name = student.name;
            }
        }
    }

    return result;
}

// Like a post
async like_post(id, userId) {

    const collection = this.#database.collection('posts');

    const query = {_id: new ObjectId(id)};
    const update = {$push: {likes: userId}};

    return await collection.updateOne(query, update);
}

async unlike_post(id, userId) {

    const collection = this.#database.collection('posts');

    const query = {_id: new ObjectId(id)};
    const update = {$pull: {likes: userId}};

    return await collection.updateOne(query, update);
}

// Add a comment to a post
async add_comment(id, userId, text) {

    const collection = this.#database.collection('posts');

    // Store comment information
    const comment = {
        userId: userId,
        text: text,
        createdAt: new Date()
    };

    const query = {_id: new ObjectId(id)};
    const update = {$push: {comments: comment}};

    return await collection.updateOne(query, update);
}

// Follow a user
// Follow or unfollow a student
async follow_user(userId, authorId, follow) {

    const collection = this.#database.collection('users');

    // Find student
    const student = await collection.findOne({
        _id: new ObjectId(authorId)
    });

    if (student === null) {
        return false;
    }

    const query = {_id: new ObjectId(userId)};

    let update;

    if (follow) {
        update = {$addToSet: {following: authorId}};
    }
    else {
        update = {$pull: {following: authorId}};
    }

    await collection.updateOne(query, update);

    return true;
}

async close() {
    await this.#client.close();
}

}

// set database using the variables from .env
const db = new Database(
    process.env.MONGODB_USERNAME,
    process.env.MONGODB_PASSWORD,
    process.env.MONGODB_DATABASE,
    process.env.MONGODB_URI
);

await db.connect();

const app = express();

app.use('/M01041173/uploads', express.static('uploads'));
app.use(express.static('public'));
app.use(bodyParser.json());

app.use(
    expressSession({
        secret: 'flink',
        cookie: { maxAge: 60000 },
        resave: false,
        saveUninitialized: true
    })
);


const uploadedFiles = new Map();

const upload = fileUpload({
    createParentPath: true,
    limits: { fileSize: 20 * 1024 * 1024, files: 1 },
    abortOnLimit: true
});

//Handle POST requests sent to /upload path
app.post('/M01041173/upload', upload, function(request, response) {

    // check to see if a file has been submitted
    if (!request.files) {
        return response.status(400).send({error: "Files missing"});
    }

    // get the uploaded file
    let myFile = request.files.media;

    // define the supported image and video formats
    const images = ["image/jpeg", "image/png", "image/webp"];
    const videos = ["video/mp4", "video/webm"];
    let file_type;

    // check the file types of the uploads
    if (images.includes(myFile.mimetype)) {
        file_type = "image";
    }
    else if (videos.includes(myFile.mimetype)) {
        file_type = "video";
    }
    else {
        return response.status(415).send({error: "Error! This file type is not supported"});
    }

    // get file extension
    let extension = myFile.mimetype.split("/")[1];

    // make sure that file name is unique
    let newFileName = uuid() + "." + extension;
    console.log(newFileName);

    // place the file in the uploads folder
    myFile.mv('./uploads/' + newFileName, function(err) {

        if (err) {
            return response.status(500).send({error: "Upload failed"});
        }

        let url = '/M01041173/uploads/' + newFileName;

        // store the uploaded file info
       	uploadedFiles.set(url, {url: url,kind: file_type});

        // send back confirmation of the upload to the client.
        response.send({
            filename: myFile.name,
            upload_files: true,
            url: url
        });
    });
});

// ensure a logged in user can access the features
function require_login(request, response, next) {

    if (request.session.userId) {
        next();
    }
    else {
        response.status(401).send({error: "Invalid please login before continuing"});
    }
}

// Communities
app.get('/M01041173/communities', require_login, get_communities);
app.post('/M01041173/communities/:code/members', require_login, change_membership);
app.delete('/M01041173/communities/:code/members', require_login, change_membership);

async function get_communities(request, response) {
    try {
        const communities = await db.get_communities(request.session.userId);
        response.send(communities);
    } catch (error) {
        response.status(500).send({ error: 'Could not load communities.' });
    }
}

async function change_membership(request, response) {
    const code = request.params.code;
    const userId = request.session.userId;
    const join = request.method === 'POST';

    try {
        let result;

        if (join) {
            result = await db.join_community(code, userId);
        }
        else {
            result = await db.leave_community(code, userId);
        }
        if (!result.matchedCount) {
            return response.status(404).send({ error: 'Community not found.' });
        }
        response.send({ joined: join });
    } catch (error) {
        response.status(500).send({ error: 'Could not update your membership.' });
    }
}

app.use('/M01041173/contents', require_login);
app.post('/M01041173/contents', create_post);
app.get('/M01041173/contents', get_posts);
app.post('/M01041173/contents/:id/likes', change_like);
app.delete('/M01041173/contents/:id/likes', change_like);
app.post('/M01041173/contents/:id/comments', add_comment);
app.post('/M01041173/following/:id', require_login, change_follow);
app.delete('/M01041173/following/:id', require_login, change_follow);

async function create_post(request, response) {
    const userId = request.session.userId;
    const data = request.body ?? {};
    if (typeof data.community !== 'string') {
        return response.status(400).send({ error: 'Choose a community.' });
    }

    if (typeof data.description !== 'string') data.description = '';

    if (typeof data?.question !== 'string') {
        return response.status(400).send({error: 'Please enter a question.'});
    }
    if (!data.question.trim()) {
        return response.status(400).json({ error: 'Please enter a question.' });
    }

    const post = {
        community: data.community,
        question: data.question.trim(),
        description: data.description.trim(),
        userId,
        createdAt: new Date(),
        likes: [],
        comments: []
    };


    if (data.mediaUrl) {
        const media = uploadedFiles.get(data.mediaUrl);

        if (!media) {
            return response.status(400).json({ error: 'Upload the attachment first.' });
        }

        post.media = media;
    }

    try {
        const savedPost = await db.add_post(post);
        return response.status(201).json(savedPost);
    } catch {
        return response.status(500).json({ error: 'Could not save the post.' });
    }
}

async function get_posts(request, response) {
    const search = request.query.q ?? '';
    if (typeof search !== 'string') return response.sendStatus(400);
    if (search.length > 120) return response.sendStatus(400);
    const view = request.query.view ?? 'all';
    const community = request.query.community;
    const studentId = request.query.studentId;
    if (view === 'student') {
        if (typeof studentId !== 'string') return response.sendStatus(400);
        if (!ObjectId.isValid(studentId)) return response.sendStatus(400);
    }
    if (!['all', 'mine', 'following', 'student'].includes(view)) {
        return response.status(400).send({ error: 'Choose a valid feed.' });
    }
    if (community !== undefined) {
        if (typeof community !== 'string') return response.sendStatus(400);
    }
    try {
        const posts = await db.getPosts(request.session.userId, view, community, studentId, search.trim());
        response.send(posts);
    } catch (error) {
        response.status(500).send({ error: 'Could not load posts.' });
    }
}

async function change_like(request, response) {
    const id = request.params.id;
    if (!ObjectId.isValid(id)) return response.sendStatus(400);
    let result;

    if (request.method === "POST") {
        result = await db.like_post(id, request.session.userId);
    }
    else {
        result = await db.unlike_post(id, request.session.userId);
    }
    if (!result.matchedCount) return response.sendStatus(404);
    response.sendStatus(204);
}

async function add_comment(request, response) {
    const id = request.params.id;
    if (!ObjectId.isValid(id)) return response.sendStatus(400);
    const text = request.body?.text;
    if (typeof text !== 'string') return response.sendStatus(400);
    if (!text.trim()) return response.sendStatus(400);
    if (text.length > 500) return response.sendStatus(400);
    const result = await db.add_comment(id, request.session.userId, text.trim());
    if (!result.matchedCount) return response.sendStatus(404);
    response.sendStatus(201);
}

async function change_follow(request, response) {
    const id = request.params.id;
    if (!ObjectId.isValid(id)) return response.sendStatus(400);
    const authorId = id.toLowerCase();
    if (authorId === request.session.userId) return response.sendStatus(400);
    const found = await db.follow_user(request.session.userId, authorId, request.method === 'POST');
    if (!found) return response.sendStatus(404);
    response.sendStatus(204);
}

// create express routes for communication between server and client 
// Find your classmates
app.get('/M01041173/users', require_login, search_users);
app.get('/M01041173/users/:id', require_login, get_student_profile);

async function search_users(request, response) {
    const userId = request.session.userId;
    const query = { _id: { $ne: new ObjectId(userId) } };
    const filters = new URLSearchParams(request.originalUrl.split('?')[1]);
    const search = (filters.get('q') ?? '').trim().replace(/^@/, '');

    // Match part of a name or username. Treat punctuation as ordinary text.
    if (search) {
        const text = new RegExp(RegExp.escape(search), 'i');
        query.$or = [{ name: text }, { username: text }];
    }

    const years = filters.getAll('year');
    const interests = filters.getAll('interest');
    if (years.length) query['profile.year'] = { $in: years };
    if (interests.length) query['profile.interests'] = { $in: interests };
    if (filters.get('programme')) query['profile.programme'] = filters.get('programme');
    if (filters.get('campus')) query['profile.campus'] = filters.get('campus');

    try {
   
    const students = await db.find_students(userId, query);

    response.send(students);
    } catch (error) {
        response.status(500).send({ error: 'Could not load classmates.' });
    }
}

async function get_student_profile(request, response) {
    const id = request.params.id;
    if (!ObjectId.isValid(id)) return response.status(400).send({ error: 'Invalid student ID.' });

    try {
        const query = { _id: new ObjectId(id) };
        const students = await db.find_students(request.session.userId, query);
        if (!students.length) return response.status(404).send({ error: 'Student not found.' });
        response.send(students[0]);
    } catch (error) {
        response.status(500).send({ error: 'Could not load this student.' });
    }
}


// Return the profile belonging to the logged in user
app.get('/M01041173/profile', async function get_profile_info(request, response) {
    const userId = request.session.userId;

    if (!userId) {
        return response.status(401).send({ error: 'Please log in.' });
    }

    try {
        const user = await db.get_profile_info(userId);
        if (!user) {
            return response.status(404).send({ error: 'Profile not found.' });
        }
        response.send(user);
    } catch (error) {
        response.status(500).send({ error: 'Could not load your profile.' });
    }
});

// Register a new user
app.post('/M01041173/users', async function(request, response) {

    // get the registeration info from client
    const data = request.body ?? {};
    for (const key of ['name', 'username', 'email', 'phone', 'dob', 'password']) {
        if (typeof data[key] !== 'string') {
            return response.status(400).send({error: 'Complete your registration details.'});
        }
    }
    const name = data.name;
    const username = data.username;
    const email = data.email.trim().toLowerCase();
    const phone = data.phone;

    // regex for registration validations 
    const name_regex = /^[a-zA-Z\s'-]+$/;
    const username_regex = /^[a-zA-Z0-9_]{3,10}$/;
    const email_regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const password_regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).{6,}$/;
    const phone_regex = /^\+9715\d{8}$/;


    // set a default profile pic
    let profile_image = '/images/default_pic.png';

    // Check date of birth
    const dob = data.dob;
    const current_year = new Date().getFullYear();
    const birth_year = Number(dob.slice(0, 4));

    // Check profile picture
    if (data.profileImageUrl) {

        const image = uploadedFiles.get(data.profileImageUrl);
        
        if (image?.kind !== 'image') {
            return response.status(400).send(
                {error: "Please upload a valid profile picture."}
            );
        }

        profile_image = image.url;
    }

    // Check full name
    if (name_regex.test(name) === false) {
        return response.status(400).send(
            {error: "Please enter your fullname"}
        );
    }

    // check username with regex
    if (username_regex.test(username) === false) {
        return response.status(400).send(
            {error: "Please enter a validate username"}
        );
    }

    // check email
    if (email_regex.test(email) === false) {
        return response.status(400).send(
            {error: "Please enter a validate email"}
        );
    }

    // validate password with regex
    if (!password_regex.test(data.password)) {
        return response.status(400).send({
            error: "Password must be 6+ characters with uppercase, lowercase & a number"
        });
    }

    // Check phone number
    if (!phone_regex.test(phone)) {
        return response.status(400).send({
            error: "Invalid UAE number. E.g., +971523080212"}
        );
    }

    if (new Date(dob).toJSON()?.slice(0, 10) !== dob) {
        return response.status(400).send({error: "Please enter your date of birth."});
    }

    if (birth_year >= current_year) {
        return response.status(400).send({error: "Please enter a date from a previous year."});
    }

    
    // Get profile details
    const profile = data.profile;

    if (!profile) {
        return response.status(400).send({
            error: "Please complete your profile."
        });
    }

    // Check programme, year and campus
    const fields = [profile.programme, profile.year, profile.campus];

    for (const field of fields) {

        if (typeof field !== 'string') {
            return response.status(400).send({
                error: "Choose your programme, year and campus."
            });
        }

        if (field.trim() === '') {
            return response.status(400).send({
                error: "Choose your programme, year and campus."
            });
        }
    }

    if (profile.programme === 'all-courses') {
        return response.status(400).send({error: 'Please select your programme.'});
    }
    if (profile.campus === 'All campuses') {
        return response.status(400).send({error: 'Please select your campus.'});
    }
    if (!Array.isArray(profile.interests)) {
        return response.status(400).send({error: 'Choose valid interests.'});
    }
    for (const interest of profile.interests) {
        if (typeof interest !== 'string') {
            return response.status(400).send({error: 'Choose valid interests.'});
        }
    }
    if (typeof profile.about !== 'string') {
        return response.status(400).send({error: 'Enter a valid bio.'});
    }
    if (profile.about.length > 200) {
        return response.status(400).send({error: 'Keep your bio within 200 characters.'});
    }

    // Save the user after all checks pass.
    const newUser = {
        profile_image: profile_image,
        name: name,
        username: username,
        email: email,
        password: data.password,
        user_dob: dob,
        phone: phone,
        profile: profile,
        complete_profile: true
    };

    try {

        // Add new user to database
        await db.add_user(newUser);

        // Send update to the client
        response.status(201).send({
            registration: true,
            message: "Account created successfully."
        });

    } catch (error) {

        if (error.code === 11000) {
            return response.status(409).send({
                error: "This email is already registered."
            });
        }

        return response.status(500).send({
            error: "Could not create the account."
        });
    }
});

// Login user
app.post('/M01041173/login', async function login_user(request, response) {
    const userLogin = request.body;
    if (typeof userLogin?.email !== 'string') {
        return response.status(400).send({error: 'Enter your email.'});
    }
    if (typeof userLogin.password !== 'string') {
        return response.status(400).send({error: 'Enter your password.'});
    }
    const user = await db.find_login_users(userLogin.email.trim().toLowerCase());

    // Find a matching user
    if (user) {
        if (user.password === userLogin.password) {

            // Store data in the session
            request.session.userId = user._id.toString();
            return response.send({loggedIn: true, email: user.email});
        }
    }

    // Have not found user
    response.status(401).send({loggedIn: false, error: "Email or password incorrect."});
});

// Check if user is logged in
app.get('/M01041173/login', function login_status(request, response) {

    if (!("userId" in request.session)) {
        response.send({loggedIn: false});
    }
    else {
        response.send({loggedIn: true});
    }
});


// Logout user
app.delete('/M01041173/login', function logout_user(request, response) {

    // Destroy session
    request.session.destroy(err => {

        if (err) {
            response.status(500).send({error: "Logout failed."});
        }
        else {
            response.send({loggedIn: false});
        }
    });
});


// Start the server
function startServer() {
    console.log('Express listening on port 8080');
}

app.listen(8080, startServer);