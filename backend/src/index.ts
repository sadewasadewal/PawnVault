import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import path from 'path';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_pawn_key_2026';

app.use(cors());
app.use(express.json());

// --- STATIC FRONTEND HOSTING FOR INTRANET ---
app.use(express.static(path.join(__dirname, '../../frontend/dist')));

// --- MIDDLEWARES ---
const authenticateToken = (req: Request, res: Response, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.status(403).json({ error: 'Token expired or invalid' });
    (req as any).user = user;
    next();
  });
};

// --- AUTH ROUTES ---
app.post('/api/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  // Mock authentication for demonstration
  if (email === 'admin@pawnshop.com' && password === 'admin123') {
    
    // Seed generic Role and Staff to ensure Database Foreign Keys do not crash
    const devRole = await prisma.role.upsert({
      where: { roleName: 'ADMIN' },
      update: {},
      create: { roleName: 'ADMIN' }
    });
    await prisma.staff.upsert({
      where: { email: 'admin@pawnshop.com' },
      update: {},
      create: { id: 'dummy-staff-id', roleId: devRole.id, name: 'Admin Staff', email: 'admin@pawnshop.com', passwordHash: 'mocked' }
    });

    const token = jwt.sign({ id: 'dummy-staff-id', role: 'ADMIN' }, JWT_SECRET, { expiresIn: '8h' });
    return res.json({ token, user: { email, role: 'ADMIN' } });
  }
  res.status(401).json({ error: 'Invalid credentials' });
});

// --- CUSTOMER ROUTES ---
app.post('/api/customers', authenticateToken, async (req: Request, res: Response) => {
  try {
    const customer = await prisma.customer.create({ data: req.body });
    res.status(201).json(customer);
  } catch (error: any) {
    res.status(400).json({ error: 'Failed to create customer', details: error.message });
  }
});

app.get('/api/customers', authenticateToken, async (req: Request, res: Response) => {
  const customers = await prisma.customer.findMany({ include: { loans: true } });
  res.json(customers);
});

// --- ITEMS ROUTES ---
app.post('/api/items', authenticateToken, async (req: Request, res: Response) => {
  try {
    const item = await prisma.pawnItem.create({ data: req.body });
    res.status(201).json(item);
  } catch (error: any) {
    res.status(400).json({ error: 'Failed to add item', details: error.message });
  }
});

// --- LOAN ROUTES ---
app.post('/api/loans', authenticateToken, async (req: Request, res: Response) => {
  try {
    const loan = await prisma.loan.create({
      data: {
        ...req.body,
        staffId: (req as any).user.id, // Usually mapped to real staff ID
      }
    });
    res.status(201).json(loan);
  } catch (error: any) {
    res.status(400).json({ error: 'Failed to issue loan', details: error.message });
  }
});

app.get('/api/loans', authenticateToken, async (req: Request, res: Response) => {
  const loans = await prisma.loan.findMany({
    include: { customer: true, pawnItem: true }
  });
  res.json(loans);
});

// --- PAYMENT ROUTES ---
app.post('/api/payments', authenticateToken, async (req: Request, res: Response) => {
  try {
    const payment = await prisma.payment.create({
      data: {
        ...req.body,
        staffId: (req as any).user.id,
      }
    });

    // If it's a SETTLEMENT, close the loan and release the item
    if (req.body.paymentType === 'SETTLEMENT') {
      await prisma.loan.update({
        where: { id: req.body.loanId },
        data: { status: 'SETTLED' }
      });
      // Find the loan to get item ID
      const loan = await prisma.loan.findUnique({ where: { id: req.body.loanId }});
      if (loan) {
         await prisma.pawnItem.update({
            where: { id: loan.itemId },
            data: { status: 'RELEASED' }
         });
      }
    }

    res.status(201).json(payment);
  } catch (error: any) {
    res.status(400).json({ error: 'Payment processing failed', details: error.message });
  }
});

// --- HEALTH ---
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

app.use((err: any, req: Request, res: Response, next: any) => {
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Any unknown route forces the React Dashboard screen
app.get('*', (req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, '../../frontend/dist/index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[server]: Internal API & Dashboard actively running!`);
  console.log(`[Access Link]: http://localhost:${PORT}`);
});
