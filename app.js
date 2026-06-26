const express = require('express');
const cookieParser = require('cookie-parser');
const usermodel=require("./model/user");
const postmodel=require('./model/posts');
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const app = express();


app.set("view engine", "ejs");

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get('/', (req, res) => {
    res.render("index");
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});

app.get('/register', (req, res) => {
    res.render('index');
});

app.get('/login', (req, res) => {
    res.render('login');
});

app.get('/logout', (req, res) => {
    res.clearCookie("token");
    res.redirect("/login");
});

app.get('/profile', isLoggedIn, async (req, res) => {
    let user = await usermodel.findOne({ email: req.user.email })
        .populate("posts");

    res.render("profile", { user });
});

app.get('/like/:id',isLoggedIn,async(req,res)=>{
    let post=await postmodel.findOne({_id:req.params}).populate("user");
post.likes.push(req.user.userid);

if(post.likes.indexOf(req.user.userid)===-1){
    post.likes.push(req.user.userid);
}else{
    post.likes.splice(post.likes.indexOf(req.user.userid),1);
}
await post.save();
console.log(req.user);

    res.render("/profile",{user});
})


app.post('/profile', isLoggedIn, async (req, res) => {
    let user = await usermodel.findOne({ email: req.user.email });
let {content}=req.body;
   let post=await  postmodel.create({
        user:user._id,
        content
    })

    user.posts.push(post._id);
await user.save();


    
    res.render('profile', { user });
});

app.post('/register', async (req, res) => {
    try {
        let { email, password, name, username, age } = req.body;

        let user = await usermodel.findOne({ email });

        if (user) {
            return res.status(400).json("User already registered");
        }

        const hash = await bcrypt.hash(password, 10);

        let newuser = await usermodel.create({
            username,
            name,
            email,
            age,
            password: hash
        });

        const token = jwt.sign(
            {
                email: newuser.email,
                userid: newuser._id
            },
            "secretkey"
        );

        res.cookie("token", token);

        return res.status(201).json(newuser);
        

    } catch (err) {
        return res.status(500).json(err.message);
    }
});



app.post('/login', async (req, res) => {
   
        let { email, password} = req.body;

        let user = await usermodel.findOne({ email });

        if (!user) {
            return res.status(500).json("something went wrong");
        }

bcrypt.compare(password,user.password,function(err,result){
    if(result){
  

        const token = jwt.sign(
            {
                email: user.email,
                userid: user._id
            },
            "secretkey"
        );

        res.cookie("token", token);

        res.redirect("/profile");

    }
 else {
        res.redirect("/login");
    }
})    
});

function isLoggedIn(req, res, next) {

    if (!req.cookies.token) {
        return res.send("You must login first");
    }

    try {
        let data = jwt.verify(req.cookies.token, "secretkey");
        req.user = data;
        next();
    } catch (err) {
        return res.send("Invalid token");
    }
}



