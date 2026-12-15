// TypeScript data types used by the frontend
// User address
  type address = {
    government: string,
    city: string,
    area: string,
    street: string,
    buildingNumber: Number,
    departmentNumber: Number,
    _id:string
  }

  // User account data
  type userData = {
    username: string,
    email: string,
    name: string,
    isAdmin: Boolean,
    phone: string,
    addresses: address[]
  }

    // Cart item
    type CartItem = {
      productId: {
        _id: string,
        imageUrls: string[],
        title: string,
        price: number
        quantity: number
        category: string
      availableQuantity:number
      slug?: string
      store?: { _id: string, name: string, slug: string } | null
      unavailable?: boolean
      }
      quantity: number;
    }

     // Product details
     type productDetails={
        imageUrls: string[];
        _id: string;
        title: string;
        details: string;
        price: number;
        category: string;
        quantity:number
       
      }
           // Server response with a product list
           type adminProductResponse = {
              message: string;
              products: productDetails[];
              currentPage: number;
              totalPages: number;
              totalProducts: number;
              deletedProductsCount: number;
            };
     

  
            
                // Order
                type Order ={
                    _id: string;
                    userId: {
                      _id: string;
                      name: string;
                      email: string;
                      phone: string;
                    };
                    products: {
                      productId: {
                        _id: string;
                        title: string;
                        price: number;
                        imageUrls: string[];
                      };
                      quantity: number;
                      _id: string;
                    }[];
                    createdAt: string;
                    totalQuantity: number;
                    totalPrice: number; 
                    address:address;
                    status: string;
                  }
            // User in the admin list
            type userType = {
          
              _id: string;
              name: string;
              email: string;
              phone: string;
              address: string;
              isBanned: boolean;
             
              isAdmin: boolean;
            };
          
            // Server response with a user list
            type responseType = {
              message: string;
              usersCount: number;
              users: userType[];
            };

     
            // Cart checkout form props
            interface BuyCartFormProps {
              items: any;//BuyCartItem[]
              totalPrice: number
              products: number
              clearCart: () => void
              clicked: boolean
              setClicked: (arg0: boolean) => void
            }

            // Category details
            type categoriesDetails = {
              _id: string;
              name: string;
              description: string;
              categoryPhoto: any
            }

            
            
            // Customer order
            type userOrder = {
              _id: string;
              userId: string;
              store?: { _id: string; name: string; slug: string };
              checkoutId?: string;
              products:{
                productId: {
                  _id: string;
                  title: string;
                  price: number;
                  imageUrls: string[];
                  slug?: string;
                } | null;
                title?: string;
                image?: string;
                price?: number;
                quantity: number;
           
              }[];
              status: string;
            totalQuantity: number;
            totalPrice: number;
            address: address;
            paymentMethod: string;
            createdAt: string;

            }