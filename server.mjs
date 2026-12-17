import { MongoClient, ServerApiVersion, ObjectId } from 'mongodb';
import express from 'express';
import bodyParser from 'body-parser';
import fileUpload from 'express-fileupload';
import { v4 as uuid } from 'uuid';
import expressSession from 'express-session';
import axios from 'axios';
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
    await collection.createIndex({ username: 1 }, { unique: true });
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

    // get the pending follow requests
    let requested = [];

    if (user.requested) {
        requested = user.requested;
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
            following: is_following,
            requested: requested.includes(user_id)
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
    const update = {$addToSet: {members: userId}};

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

        if (!following.includes(studentId)) {
            return [];
        }
        query.userId = studentId;
    }

    // get posts of people i follow 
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
    const update = {$addToSet: {likes: userId}};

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

    // send request to follow user
    if (follow) {
        query.following = {$ne: authorId};
        update = {$addToSet: {requested: authorId}};
    }
    else {
        // unfollow or cancel request
        update = {$pull: {following: authorId, requested: authorId}};
    }

    await collection.updateOne(query, update);

    return true;
}

// get the follow requests
async get_requests(userId) {

    const collection = this.#database.collection("users");
    const query = {requested: userId};
    const options = {projection: {name: 1, username: 1}};

    return await collection.find(query, options).toArray();
}

// Accept follow request
async accept_request(userId, studentId) {

    const collection = this.#database.collection("users");
    const query = {
        _id: new ObjectId(studentId),
        requested: userId
    };
    const update = {
        $addToSet: {following: userId},
        $pull: {requested: userId}
    };

    return await collection.updateOne(query, update);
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
        cookie: { maxAge: 3600000  },
        resave: false,
        saveUninitialized: true
    })
);

// creating a registration session
app.post('/M01041173/register-session', (request, response) => {

    request.session.registering = true;

    response.send({
        message: "Registration has been started."
    });
});

const uploadedFiles = new Map();

const upload = fileUpload({
    createParentPath: true,
    limits: { fileSize: 20 * 1024 * 1024, files: 1 },
    abortOnLimit: true
});

// upload the image and video
app.post('/M01041173/upload', require_login, upload, save_file);

// upload registered user's profile pic
app.post('/M01041173/profile-upload', registration_session, upload, save_file);

// check the session
function registration_session(request, response, next) {

    if (request.session.registering) {
        next();
    }
    else {
        response.status(401).send({error: "Error please register first!"});
    }
}


// save the uploaded file
function save_file(request, response) {

    // check to see if a file has been submitted
    if (!request.files) {
        return response.status(400).send({error: "Files missing"});
    }

    // get the uploaded file
    let myFile = request.files.media;

    // esnure the file exists
    if (!myFile) {
        return response.status(400).send({error: "Files missing"});
    }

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

    // only allowing to upload images during registration
    if (request.path === "/M01041173/profile-upload") {

        if (file_type !== "image") {
            return response.status(400).send({
                error: "Error please upload an image."
            });
        }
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

        // store the uploaded image in session
        if (request.path === "/M01041173/profile-upload") {
            request.session.profileImageUrl = url;
        }

        // store the uploaded file info
       	uploadedFiles.set(url, {url: url,kind: file_type});

        // send back confirmation of the upload to the client.
        response.send({
            filename: myFile.name,
            upload_files: true,
            url: url
        });
    });
}

// ensure a logged in user can access the features
function require_login(request, response, next) {

    if (!("userId" in request.session)) {
        response.status(401).send({error: "Please login before continuing."});
        return;
    }

    next();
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

// get follow notifications
app.get("/M01041173/requests", require_login, async (request, response) => {

    const userId = request.session.userId;
    const requests = await db.get_requests(userId);
    response.send(requests);
});

// accept the follow request
app.post("/M01041173/requests/:id", require_login, async (request, response) => {

    const userId = request.session.userId;
    const studentId = request.params.id;

    if (!ObjectId.isValid(studentId)) {
        return response.status(400).send({error: "Error invalid request."})
    }

    const result = await db.accept_request(userId, studentId);

    if (result.matchedCount === 0) {
        return response.status(404).send(
        {error: "Error! the requested information not found."})
    }

    response.send({accepted: true});
});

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
app.post('/M01041173/follow/:id', require_login, change_follow);
app.delete('/M01041173/follow/:id', require_login, change_follow);

// retrive the posts of students who you follow
app.get('/M01041173/feed', require_login, async (request, response) => {

    const userId = request.session.userId;
    const community = request.query.community;

    if (community !== undefined) {
        if (typeof community !== "string") {
            return response.status(400).send({error: "Error invalid community."});
        }
    }
    const posts = await db.getPosts(userId, "following", community);

    response.send(posts);
});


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
    if (typeof search !== 'string') return response.status(400).send({error: "Error invalid request."})
    if (search.length > 120) return response.status(400).send({error: "Error invalid request."})
    const view = request.query.view ?? 'all';
    const community = request.query.community;
    const studentId = request.query.studentId;
    if (view === 'student') {
        if (typeof studentId !== 'string') return response.status(400).send({error: "Error the request was Invalid!"});
        if (!ObjectId.isValid(studentId)) return response.status(400).send({error: "Error the request was Invalid!"});
    }
    if (!['all', 'mine', 'following', 'student'].includes(view)) {
        return response.status(400).send({ error: 'Choose a valid feed.' });
    }
    if (community !== undefined) {
        if (typeof community !== 'string') return response.status(400).send({error: "Error the request was Invalid!"});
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
    if (!ObjectId.isValid(id)) return response.status(400).send({error: "Error the request was Invalid!"});
    let result;

    if (request.method === "POST") {
        result = await db.like_post(id, request.session.userId);
    }
    else {
        result = await db.unlike_post(id, request.session.userId);
    }
    if (!result.matchedCount) return response.status(404).send(
        {error: "Error! the requested information not found."})
   
    response.send({message: "Like has been updated!."});
}

async function add_comment(request, response) {
    const id = request.params.id;
    if (!ObjectId.isValid(id)) return response.status(400).send({error: "Error the request was Invalid!"});
    const text = request.body?.text;
    if (typeof text !== 'string') return response.status(400).send({error: "Error the request was Invalid!"});
    if (!text.trim()) return response.status(400).send({error: "Error the request was Invalid!"});
    if (text.length > 500) return response.status(400).send({error: "Error the request was Invalid!"});
    const result = await db.add_comment(id, request.session.userId, text.trim());
    if (!result.matchedCount) return response.status(404).send(
        {error: "Error! the requested information not found."})
    response.status(201).send({message: "Comment has been added."});
}

async function change_follow(request, response) {
    const id = request.params.id;
    if (!ObjectId.isValid(id)) return response.status(400).send({error: "Error the request was Invalid!"});
    const authorId = id.toLowerCase();
    if (authorId === request.session.userId) return response.status(400).send({error: "Error the request was Invalid!"});
    const found = await db.follow_user(request.session.userId, authorId, request.method === 'POST');
    if (!found) return response.status(404).send(
        {error: "Error! the requested information not found."})
        
    response.send({message: "The follow status has been updated successfully."});
}

// create express routes for communication between server and client 
// Find your classmates
app.get('/M01041173/users', require_login, search_users);
app.get('/M01041173/users/:id', require_login, get_student_profile);




// Search and filter classmates
async function search_users(request, response) {

    const userId = request.session.userId;

    // Exclude the logged in student
    const query = {_id: {$ne: new ObjectId(userId)}};

    // Get search and filter values
    const search = request.query.q;
    const programme = request.query.programme;
    const year = request.query.year;

    // Search by name or username
    if (typeof search === "string") {

        const keyword = search.trim().replace(/^@/, "");

        if (keyword) {
            const text = new RegExp(RegExp.escape(keyword), "i");

            query.$or = [
                {name: text},
                {username: text}
            ];
        }
    }

    // Filter by programme
    if (typeof programme === "string") {
        if (programme) {
            query["profile.programme"] = programme;
        }
    }

    // Filter by year
    if (year) {
        query["profile.year"] = {$in: [].concat(year)};
    }

    // Get matching students from MongoDB
    const students = await db.find_students(userId, query);

    // Send students to client
    response.send(students);
}

// get the selected user's profile details
async function get_student_profile(request, response) {
    const id = request.params.id;

    // get the student's id
    const query = { _id: new ObjectId(id) };
    const students = await db.find_students(request.session.userId, query);

    if (!students.length){
        return response.status(404).send({error:"Invalid! student not found"});
    }
    
    response.send(students[0])
}


// get the logged in user's profile
app.get('/M01041173/profile', require_login, async (request, response) => {

    // get user id and the profile
    const userId = request.session.userId;
    const user = await db.get_profile_info(userId)

    if (!user) {
        return response.status(401).send({ error: 'Invalid! Profile not found' });
    }

    // send profile back
    response.send(user);
});

// Register the user
app.post('/M01041173/users', async (request, response) => {

    // Get data from message body
    const data = request.body;

    if (!data) {
        return response.status(400).send({error: "Please enter your registration details."});
    }

    // Check registration fields
    const fields = [data.name, data.username, data.email, data.password, data.phone, data.dob];

    for (const field of fields) {
        if (typeof field !== "string") {
            return response.status(400).send({error: "Complete your registration details."});
        }
    }

    // Get registration details
    const name = data.name.trim();
    const username = data.username.trim();
    const email = data.email.trim().toLowerCase();
    const phone = data.phone;
    const dob = data.dob;

    // set a default profile picture
    let profile_image = '/images/default_pic.png';

    // Check profile picture
    if (!data.profileImageUrl) {

        return response.status(400).send({
            error: "Please upload a profile picture."
        });
    
    }
    // get the uploaded image
    const image = uploadedFiles.get(data.profileImageUrl);

    // validate the uploaded image
    if (data.profileImageUrl !== request.session.profileImageUrl) {
        return response.status(400).send({
            error: "Error please upload your profile picture."
        });
    }
    
    if (!image) {
        return response.status(400).send({error: "Image not found."});
    }

    if (image.kind !== "image") {
        return response.status(400).send({error: "Error please upload an image."});
    }

    profile_image = image.url;

    // Get ther user's profile details
    const profile = data.profile;

    if (!profile) {
        return response.status(400).send({error: "Please complete your profile."});
    }

    // perform validations for the profile setup fields
    if (profile.programme === 'all-courses') {
        return response.status(400).send({error: 'Please select your programme.'});
    }

    if (profile.campus === 'All campuses') {
        return response.status(400).send({error: 'Please select your campus.'});
    }

    if (typeof profile.about !== 'string') {
        return response.status(400).send({error: 'Please enter a valid bio.'});
    }
    if (profile.about.length > 200) {
        return response.status(400).send({error: 'Invalid! your bio should be within 200 characters.'});
    }

    // save the profile information after validations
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

        // adding new user to database
        await db.add_user(newUser);

        // finish the registration session
        delete request.session.registering;
        delete request.session.profileImageUrl;

        // sending update to client
        response.status(201).send({
            registration: true,
            message: "Account was successfully created."
        });

    } catch (error) {

    // error handling for duplicates
    if (error.code === 11000) {

        // prevent duplicate username
        if (error.keyPattern.username) {
            return response.status(409).send({error: "Invalid this username already exsists"});
        }

        // prevent duplicate email
        if (error.keyPattern.email) {
            return response.status(409).send({error: "Invalid this email already exsists"});
        }
    }

        return response.status(500).send({error: "Invalid unable to create the account."});
    }
});

// Logs the user in
app.post('/M01041173/login', async (request, response) => {

    const userLogin = request.body;

    if (!userLogin) {
        return response.status(400).send({error: "Error! Please enter your login details"});
    }

    // Look to see if we have a matching user
    const email = String(userLogin.email).toLowerCase();
    const user = await db.find_login_users(email);

    // Find matching user
    if (user) {
        if (user.password === userLogin.password) {

            // Store details of logged in user in request.session
            request.session.userId = user._id.toString();

            // Respond and quit
            response.send({login: true, email: user.email});
            return;
        }
    }

    // Have not found user
    response.status(401).send({login: false, error: "Email or the password is incorrect."});
});

// Return user's login status
app.get('/M01041173/login', function login_status(request, response) {

    if (!("userId" in request.session)) {
        response.send({login: false});
    }
    else {
        response.send({login: true});
    }
});


// Log ther user out
app.delete('/M01041173/login', function logout_user(request, response) {

    // Destroy session
    request.session.destroy(err => {

        if (err) {
            response.status(500).send({error: "Error! logout is failed"});
        }
        else {
            response.send({login: false});
        }
    });
});

////////////////////////////////////////
// Campus resources - external APIs
////////////////////////////////////////

// get dubai weather
app.get('/M01041173/weather', require_login, async (request, response) => {

    const url = "https://api.open-meteo.com/v1/forecast?latitude=25.2048&longitude=55.2708&current=temperature_2m,weather_code";

    const result = await axios.get(url);
    const weather = result.data.current;

    response.send({
        temperature: weather.temperature_2m,
        code: weather.weather_code
    });


});

// search study books
app.get('/M01041173/books', require_login, async (request, response) => {

    const topic = request.query.q;

    const url = "https://openlibrary.org/search.json?q=" +
        encodeURIComponent(topic) + "&fields=title,author_name&limit=5";

    const result = await axios.get(url);

    response.send(result.data.docs);
});


////////////////////////////
// AI Integration section
////////////////////////////

const groq_url = "https://api.groq.com/openai/v1/chat/completions";

///////////////////
// Feature 1
//////////////////

// improving the grammar of the post description
app.post('/M01041173/grammar', require_login, async (request, response) => {

    const description = request.body.description;

    // the prompt for AI
    const prompt = "Correct the grammar and spelling of the following text. Keep the original meaning. Return only the corrected text: " + description;

    // sending the request to Groq
    const result = await axios.post(groq_url, {

        model: "openai/gpt-oss-20b",

        messages: [
            {role: "user", content: prompt}
        ]

    }, {
        headers: {
            Authorization: "Bearer " + process.env.GROQ_API_KEY
        }
    });

    // get the result - corrected grammer
    const grammar = result.data.choices[0].message.content;

    response.send({grammar: grammar});
});

///////////////////
// Feature 2
///////////////////

// suggest the user a books based thier profile
app.get('/M01041173/recommend-books', require_login, async (request, response) => {

    // geting thier profile info
    const user = await db.get_profile_info(request.session.userId);
    const programme = user.profile.programme;
    const year = user.profile.year;

    // prompt for AI recommendation 
    const prompt = `Recommend one book search topic for a ${year} student studying ${programme}. Return only the topic.`;

    // send the request to groq
    const result = await axios.post(groq_url, {
        model: "openai/gpt-oss-20b",
        messages: [
            {role: "user", content: prompt}
        ]
    }, {
        headers: {
            Authorization: "Bearer " + process.env.GROQ_API_KEY
        }
    });

    // extract recommendation
    const topic = result.data.choices[0].message.content;

    response.send({topic: topic});
});

// starting the server
app.listen(8080);
console.log("Listening on port 8080");