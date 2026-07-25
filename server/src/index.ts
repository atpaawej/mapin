import { createContainer } from './api';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;

const app = createContainer();

app.listen(PORT, () => {
  console.log(`MapIn server running on http://localhost:${PORT}`);
});
