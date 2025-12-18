import { PrismaClient } from '@prisma/client';
import { CartService } from '@/services/cartService';
import { OrderService } from '@/services/orderService';

const prisma = new PrismaClient();

async function testStockValidation() {
  try {
    console.log('Probando validación de stock en tiempo real...\n');

    const product = await prisma.product.findFirst({
      where: { active: true, stock: { gt: 0 } },
      select: {
        id: true,
        name: true,
        sku: true,
        stock: true,
        basePrice: true
      }
    });

    if (!product) {
      console.log('No hay productos con stock para probar');
      console.log('Crea algunos productos o actualiza el stock');
      return;
    }

    console.log('Producto encontrado:');
    console.log(`   Nombre: ${product.name}`);
    console.log(`   SKU: ${product.sku}`);
    console.log(`   Stock: ${product.stock}`);
    console.log(`   Precio: $${product.basePrice}\n`);

    const user = await prisma.user.findFirst({
      where: { validated: true },
      select: {
        id: true,
        email: true,
        type: true
      }
    });

    if (!user) {
      console.log('No hay usuarios validados para probar');
      return;
    }

    console.log('Usuario de prueba:');
    console.log(`   Email: ${user.email}`);
    console.log(`   Tipo: ${user.type}\n`);

    console.log('Test 1: Agregar al carrito (stock suficiente)');
    try {
      const quantity = Math.min(1, product.stock);
      await CartService.addToCart(product.id, quantity, {
        id: user.id,
        email: user.email,
        type: user.type as 'NATURAL' | 'EMPRESA',
        validated: true,
        role: 'USER'
      });
      console.log(`   Éxito: Se agregó ${quantity} unidad al carrito\n`);
    } catch (error: any) {
      console.log(`   Error: ${error.message}\n`);
    }

    console.log('Test 2: Agregar al carrito (stock insuficiente)');
    try {
      const excessiveQuantity = product.stock + 10;
      await CartService.addToCart(product.id, excessiveQuantity, {
        id: user.id,
        email: user.email,
        type: user.type as 'NATURAL' | 'EMPRESA',
        validated: true,
        role: 'USER'
      });
      console.log(`   Error: Debería haber fallado pero no falló\n`);
    } catch (error: any) {
      console.log(`   Éxito: Correctamente rechazado - ${error.message}\n`);
    }

    console.log('Test 3: Validación en creación de pedido');
    try {
      const validation = await OrderService.validateProductsAndStock([
        {
          productId: product.id,
          quantity: Math.min(1, product.stock),
          unitPrice: Number(product.basePrice),
          discount: 0
        }
      ]);

      if (validation.isValid) {
        console.log('   Validación exitosa: Stock suficiente\n');
      } else {
        console.log(`   Validación fallida: ${validation.error}\n`);
      }
    } catch (error: any) {
      console.log(`   Error: ${error.message}\n`);
    }

    console.log('Test 4: Validación con stock insuficiente');
    try {
      const validation = await OrderService.validateProductsAndStock([
        {
          productId: product.id,
          quantity: product.stock + 10,
          unitPrice: Number(product.basePrice),
          discount: 0
        }
      ]);

      if (!validation.isValid) {
        console.log(`   Validación correcta: ${validation.error}\n`);
      } else {
        console.log('   Error: Debería haber fallado pero no falló\n');
      }
    } catch (error: any) {
      console.log(`   Éxito: Correctamente rechazado - ${error.message}\n`);
    }

    console.log('Pruebas de validación de stock completadas\n');

  } catch (error: any) {
    console.error('Error en pruebas:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

testStockValidation();

