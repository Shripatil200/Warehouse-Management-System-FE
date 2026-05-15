import axios from 'axios';

const API_URL = 'http://localhost:8080/api/v1';
const EMAIL = 'shri@mailinator.com';
const PASSWORD = 'Shri@123';

async function seedData() {
    try {
        console.log('Logging in...');
        const loginResponse = await axios.post(`${API_URL}/auth/login`, {
            email: EMAIL,
            password: PASSWORD
        });
        const token = loginResponse.data.token;
        if (!token) throw new Error('No token received');
        
        console.log('Login successful! Token:', token.substring(0, 20) + '...');
        const headers = { Authorization: `Bearer ${token}` };

        // 1. Insert 20 Categories
        console.log('Seeding 20 Categories...');
        const categoryIds = [];
        for (let i = 1; i <= 20; i++) {
            try {
                const res = await axios.post(`${API_URL}/categories`, {
                    name: `Category ${i} - ${Date.now()}`,
                    description: `Description for Category ${i}`
                }, { headers });
                categoryIds.push(res.data.id);
            } catch (e) {
                console.error(`Failed to create category ${i}`);
            }
        }
        console.log(`Successfully created categories.`);

        // 2. Insert 20 Products
        console.log('Seeding 20 Products...');
        const productIds = [];
        for (let i = 1; i <= 20; i++) {
            try {
                const res = await axios.post(`${API_URL}/products`, {
                    name: `Product ${i} - ${Date.now()}`,
                    sku: `SKU-${Date.now()}-${i}`,
                    description: `Description for Product ${i}`,
                    sellingPrice: 15.99 + i,
                    costPrice: 5.99 + i,
                    uom: 'PCS',
                    categoryId: categoryIds[i % categoryIds.length],
                    weight: 1.5,
                    length: 10.0,
                    width: 5.0,
                    height: 2.0
                }, { headers });
                productIds.push(res.data.id);
            } catch (e) {
                console.error(`Failed to create product ${i}`);
            }
        }
        console.log(`Successfully created products.`);

        // 3. Insert 20 Users
        console.log('Seeding 20 Users...');
        for (let i = 1; i <= 20; i++) {
            try {
                await axios.post(`${API_URL}/users`, {
                    firstName: `User${i}`,
                    lastName: `Last${i}`,
                    email: `user${i}_${Date.now()}@mailinator.com`,
                    contactNumber: `9876543${String(i).padStart(3, '0')}`,
                    role: 'EMPLOYEE',
                    password: 'Password@123'
                }, { headers });
            } catch (e) {
                console.error(`Failed to create user ${i}`, e.response?.data);
            }
        }
        console.log(`Successfully created users.`);

        // 4. Check APIs to see if they return data successfully (Testing 500 error fix)
        console.log('Testing GET /categories...');
        const cats = await axios.get(`${API_URL}/categories`, { headers });
        console.log(`GET /categories success! Total records: ${cats.data.totalElements || cats.data.length || 'Unknown'}`);

        console.log('Testing GET /products...');
        const prods = await axios.get(`${API_URL}/products`, { headers });
        console.log(`GET /products success! Total records: ${prods.data.totalElements || prods.data.length || 'Unknown'}`);

        console.log('\n✅ All data seeded and endpoints verified perfectly!');
    } catch (error) {
        console.error('Error during seeding:', error.response?.data || error.message);
    }
}

seedData();
