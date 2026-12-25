import { db } from '../firebase';
import { collection, getDocs, addDoc, updateDoc, doc, getDocFromServer } from 'firebase/firestore';

import { Product } from '../types';

const PRODUCTS_COLLECTION = 'products';
const withTimeout = <T>(promise: Promise<T>, timeoutMs: number = 15000): Promise<T> => {
    return Promise.race([
        promise,
        new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs)
        )
    ]);
};

export const productService = {
    getProducts: async (): Promise<Product[]> => {
        const snapshot = await getDocs(collection(db, PRODUCTS_COLLECTION));
        // Filter out soft-deleted products
        const products = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() } as Product))
            .filter(p => !p.isDeleted);

        return products;
    },
    getProductById: async (id: string): Promise<Product | null> => {
        const docRef = doc(db, PRODUCTS_COLLECTION, id);
        const docSnap = await withTimeout(getDocFromServer(docRef));
        if (docSnap.exists()) {
            const product = { id: docSnap.id, ...docSnap.data() } as Product;
            if (product.isDeleted) return null; // Treat soft-deleted as not found
            return product;
        }
        return null;
    },
    addProduct: async (product: Omit<Product, 'id'>): Promise<Product> => {
        console.log("productService: Adding product to Firestore...", product.name);
        const docRef = await withTimeout(addDoc(collection(db, PRODUCTS_COLLECTION), { ...product, isDeleted: false }));
        console.log("productService: Product added with ID:", docRef.id);

        return { id: docRef.id, ...product };
    },
    updateProduct: async (product: Product): Promise<void> => {
        const docRef = doc(db, PRODUCTS_COLLECTION, product.id);
        const { id, ...data } = product;
        await withTimeout(updateDoc(docRef, data));
    },
    deleteProduct: async (id: string): Promise<void> => {
        const docRef = doc(db, PRODUCTS_COLLECTION, id);
        // Soft delete: update isDeleted to true
        await withTimeout(updateDoc(docRef, { isDeleted: true }));
    }
};
