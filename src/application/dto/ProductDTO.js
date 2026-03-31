import Product from '../../core/entities/Product.js'

export default class ProductDTO {
  static fromRequest(body) {
    const entity = new Product({
      name: body.name,
      description: body.description,
      price: body.price,
      quantity: body.quantity,
      status: body.status,
    })
    return entity.validate()
  }
}
