const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const cors = require('cors');

const app = express();
app.use(bodyParser.json());
app.use(cors());

const SECRET_KEY = 'clave_secreta_para_jwt';

const getBooks = () => JSON.parse(fs.readFileSync('./data/books.json'));
const saveBooks = (data) => fs.writeFileSync('./data/books.json', JSON.stringify(data, null, 2));
const getUsers = () => JSON.parse(fs.readFileSync('./data/users.json'));
const saveUsers = (data) => fs.writeFileSync('./data/users.json', JSON.stringify(data, null, 2));

app.get('/', (req, res) => {
  const books = getBooks();
  res.json(books);
});

app.get('/review/:id', (req, res) => {
  const books = getBooks();
  const book = books[req.params.id];
  if (!book) return res.status(404).json({ message: 'Libro no encontrado' });
  res.json({ review: book.review });
});

app.post('/register', (req, res) => {
  const users = getUsers();
  const { username, password } = req.body;
  if (users.users.find(u => u.username === username)) return res.status(400).json({ message: 'Usuario ya existe' });
  const hashed = bcrypt.hashSync(password, 8);
  users.users.push({ username, password: hashed });
  saveUsers(users);
  res.json({ message: 'Usuario registrado exitosamente' });
});

app.post('/customer/login', (req, res) => {
  const users = getUsers();
  const { username, password } = req.body;
  const user = users.users.find(u => u.username === username);
  if (!user || !bcrypt.compareSync(password, user.password)) return res.status(401).json({ message: 'Credenciales incorrectas' });
  const token = jwt.sign({ username }, SECRET_KEY, { expiresIn: '1h' });
  res.json({ token });
});

const verifyToken = (req, res, next) => {
  const header = req.headers['authorization'];
  if (!header) return res.status(403).json({ message: 'Token requerido' });
  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({ message: 'Token inválido o expirado' });
  }
};

app.put('/customer/auth/review/:id', verifyToken, (req, res) => {
  const books = getBooks();
  const book = books[req.params.id];
  if (!book) return res.status(404).json({ message: 'Libro no encontrado' });
  book.review = req.body.review || book.review;
  saveBooks(books);
  res.json({ message: 'Reseña actualizada', book });
});

app.post('/books', (req, res) => {
  const books = getBooks();
  const newId = Date.now().toString();
  books[newId] = { id: newId, ...req.body };
  saveBooks(books);
  res.json({ message: 'Libro creado', book: books[newId] });
});

app.put('/books/:id', (req, res) => {
  const books = getBooks();
  if (!books[req.params.id]) return res.status(404).json({ message: 'Libro no encontrado' });
  books[req.params.id] = { ...books[req.params.id], ...req.body };
  saveBooks(books);
  res.json({ message: 'Libro actualizado', book: books[req.params.id] });
});

app.delete('/books/:id', (req, res) => {
  const books = getBooks();
  if (!books[req.params.id]) return res.status(404).json({ message: 'Libro no encontrado' });
  delete books[req.params.id];
  saveBooks(books);
  res.json({ message: 'Libro eliminado' });
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Servidor ejecutándose en http://localhost:${PORT}`));
