import {
	Badge,
	Button,
	Card,
	Col,
	DatePicker,
	Divider,
	Form,
	Input,
	InputNumber,
	Modal,
	Row,
	Select,
	Space,
	Statistic,
	Table,
	Tabs,
	Tag,
	message,
	Progress,
} from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import moment from 'moment';
import type { Moment } from 'moment';
import { useCallback, useEffect, useMemo, useState } from 'react';

const { RangePicker } = DatePicker;
const { TabPane } = Tabs;

type ProductStatus = 'Còn hàng' | 'Sắp hết' | 'Hết hàng';
type OrderStatus = 'Chờ xử lý' | 'Đang giao' | 'Hoàn thành' | 'Đã hủy';

type Product = {
	id: number;
	name: string;
	category: string;
	price: number;
	quantity: number;
};

type OrderProduct = {
	productId: number;
	productName: string;
	quantity: number;
	price: number;
};

type Order = {
	id: string;
	customerName: string;
	phone: string;
	address: string;
	products: OrderProduct[];
	totalAmount: number;
	status: OrderStatus;
	createdAt: string;
};

type ProductFormValues = {
	name: string;
	category: string;
	price: number;
	quantity: number;
};

type CreateOrderFormValues = {
	customerName: string;
	phone: string;
	address: string;
	selectedProductIds: number[];
	quantities: Record<string, number>;
};

const PRODUCT_STORAGE_KEY = 'pm_products_v2';
const ORDER_STORAGE_KEY = 'pm_orders_v2';

const ORDER_STATUS_OPTIONS: OrderStatus[] = ['Chờ xử lý', 'Đang giao', 'Hoàn thành', 'Đã hủy'];

const initialProducts: Product[] = [
	{ id: 1, name: 'Laptop Dell XPS 13', category: 'Laptop', price: 25000000, quantity: 15 },
	{ id: 2, name: 'iPhone 15 Pro Max', category: 'Điện thoại', price: 30000000, quantity: 8 },
	{ id: 3, name: 'Samsung Galaxy S24', category: 'Điện thoại', price: 22000000, quantity: 20 },
	{ id: 4, name: 'iPad Air M2', category: 'Máy tính bảng', price: 18000000, quantity: 5 },
	{ id: 5, name: 'MacBook Air M3', category: 'Laptop', price: 28000000, quantity: 12 },
	{ id: 6, name: 'AirPods Pro 2', category: 'Phụ kiện', price: 6000000, quantity: 0 },
	{ id: 7, name: 'Samsung Galaxy Tab S9', category: 'Máy tính bảng', price: 15000000, quantity: 7 },
	{ id: 8, name: 'Logitech MX Master 3', category: 'Phụ kiện', price: 2500000, quantity: 25 },
];

const initialOrders: Order[] = [
	{
		id: 'DH001',
		customerName: 'Nguyen Van A',
		phone: '0912345678',
		address: '123 Nguyen Hue, Q1, TP.HCM',
		products: [{ productId: 1, productName: 'Laptop Dell XPS 13', quantity: 1, price: 25000000 }],
		totalAmount: 25000000,
		status: 'Chờ xử lý',
		createdAt: '2024-01-15',
	},
];

const formatCurrency = (value: number) => `${value.toLocaleString('vi-VN')} VND`;

const getProductStatus = (quantity: number): ProductStatus => {
	if (quantity === 0) {
		return 'Hết hàng';
	}
	if (quantity <= 10) {
		return 'Sắp hết';
	}
	return 'Còn hàng';
};

const PRODUCT_STATUS_COLOR: Record<ProductStatus, string> = {
	'Còn hàng': 'green',
	'Sắp hết': 'orange',
	'Hết hàng': 'red',
};

const ORDER_STATUS_COLOR: Record<OrderStatus, string> = {
	'Chờ xử lý': 'gold',
	'Đang giao': 'blue',
	'Hoàn thành': 'green',
	'Đã hủy': 'red',
};

const getNextOrderId = (orders: Order[]) => {
	const maxId = orders.reduce((currentMax, order) => {
		const parsed = Number(order.id.replace('DH', ''));
		if (Number.isNaN(parsed)) {
			return currentMax;
		}
		return Math.max(currentMax, parsed);
	}, 0);

	return `DH${String(maxId + 1).padStart(3, '0')}`;
};

const ProductManagement = () => {
	const [products, setProducts] = useState<Product[]>(initialProducts);
	const [orders, setOrders] = useState<Order[]>(initialOrders);
	const [isStorageReady, setIsStorageReady] = useState(false);
	const [activeTab, setActiveTab] = useState('products');

	const [productKeyword, setProductKeyword] = useState('');
	const [productCategoryFilter, setProductCategoryFilter] = useState<string>('all');
	const [productStatusFilter, setProductStatusFilter] = useState<ProductStatus | 'all'>('all');
	const [productMinPrice, setProductMinPrice] = useState<number | undefined>(undefined);
	const [productMaxPrice, setProductMaxPrice] = useState<number | undefined>(undefined);
	const [productPagination, setProductPagination] = useState<TablePaginationConfig>({
		current: 1,
		pageSize: 5,
	});

	const [editingProduct, setEditingProduct] = useState<Product | null>(null);
	const [isEditProductModalVisible, setIsEditProductModalVisible] = useState(false);

	const [orderKeyword, setOrderKeyword] = useState('');
	const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
	const [orderDateRange, setOrderDateRange] = useState<[Moment, Moment] | null>(null);
	const [orderDetail, setOrderDetail] = useState<Order | null>(null);

	const [editProductForm] = Form.useForm<ProductFormValues>();
	const [orderForm] = Form.useForm<CreateOrderFormValues>();

	const selectedProductIds = Form.useWatch('selectedProductIds', orderForm) || [];
	const watchedQuantities = Form.useWatch('quantities', orderForm) || {};

	useEffect(() => {
		if (typeof window === 'undefined') {
			return;
		}

		try {
			const storedProducts = window.localStorage.getItem(PRODUCT_STORAGE_KEY);
			if (storedProducts) {
				const parsedProducts = JSON.parse(storedProducts) as Product[];
				if (Array.isArray(parsedProducts) && parsedProducts.length) {
					setProducts(parsedProducts);
				}
			}

			const storedOrders = window.localStorage.getItem(ORDER_STORAGE_KEY);
			if (storedOrders) {
				const parsedOrders = JSON.parse(storedOrders) as Order[];
				if (Array.isArray(parsedOrders) && parsedOrders.length) {
					setOrders(parsedOrders);
				}
			}
		} catch (error) {
			message.warning('Không thể đọc dữ liệu localStorage, sử dụng dữ liệu mặc định');
		}

		setIsStorageReady(true);
	}, []);

	useEffect(() => {
		if (!isStorageReady || typeof window === 'undefined') {
			return;
		}

		window.localStorage.setItem(PRODUCT_STORAGE_KEY, JSON.stringify(products));
		window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(orders));
	}, [products, orders, isStorageReady]);

	useEffect(() => {
		setProductPagination((prev) => ({ ...prev, current: 1 }));
	}, [productKeyword, productCategoryFilter, productStatusFilter, productMinPrice, productMaxPrice]);

	const productLookup = useMemo(() => {
		const map = new Map<number, Product>();
		products.forEach((product) => {
			map.set(product.id, product);
		});
		return map;
	}, [products]);

	const categories = useMemo(() => {
		return Array.from(new Set(products.map((product) => product.category)));
	}, [products]);

	const filteredProducts = useMemo(() => {
		const normalizedKeyword = productKeyword.trim().toLowerCase();
		const effectiveMinPrice = productMinPrice ?? 0;
		const effectiveMaxPrice = productMaxPrice ?? Number.MAX_SAFE_INTEGER;
		const minPrice = Math.min(effectiveMinPrice, effectiveMaxPrice);
		const maxPrice = Math.max(effectiveMinPrice, effectiveMaxPrice);

		return products.filter((product) => {
			const status = getProductStatus(product.quantity);
			const matchKeyword = !normalizedKeyword || product.name.toLowerCase().includes(normalizedKeyword);
			const matchCategory = productCategoryFilter === 'all' || product.category === productCategoryFilter;
			const matchStatus = productStatusFilter === 'all' || status === productStatusFilter;
			const matchPrice = product.price >= minPrice && product.price <= maxPrice;

			return matchKeyword && matchCategory && matchStatus && matchPrice;
		});
	}, [products, productKeyword, productCategoryFilter, productStatusFilter, productMinPrice, productMaxPrice]);

	const filteredOrders = useMemo(() => {
		const normalizedKeyword = orderKeyword.trim().toLowerCase();

		return orders.filter((order) => {
			const matchKeyword =
				!normalizedKeyword ||
				order.id.toLowerCase().includes(normalizedKeyword) ||
				order.customerName.toLowerCase().includes(normalizedKeyword);
			const matchStatus = orderStatusFilter === 'all' || order.status === orderStatusFilter;

			let matchDate = true;
			if (orderDateRange) {
				const createdDate = moment(order.createdAt, 'YYYY-MM-DD', true);
				matchDate = createdDate.isValid() && createdDate.isBetween(orderDateRange[0], orderDateRange[1], 'day', '[]');
			}

			return matchKeyword && matchStatus && matchDate;
		});
	}, [orders, orderKeyword, orderStatusFilter, orderDateRange]);

	const selectedOrderProducts = useMemo(() => {
		return selectedProductIds
			.map((productId: number) => {
				const product = productLookup.get(productId);
				if (!product) {
					return null;
				}
				const quantity = Number(watchedQuantities?.[String(productId)] || 0);
				return {
					productId: product.id,
					productName: product.name,
					price: product.price,
					quantity,
				};
			})
			.filter(Boolean) as OrderProduct[];
	}, [selectedProductIds, watchedQuantities, productLookup]);

	const orderPreviewTotal = useMemo(() => {
		return selectedOrderProducts.reduce((sum, item) => sum + item.price * item.quantity, 0);
	}, [selectedOrderProducts]);

	const dashboardStats = useMemo(() => {
		const totalProducts = products.length;
		const inventoryValue = products.reduce((sum, product) => sum + product.price * product.quantity, 0);
		const totalOrders = orders.length;
		const revenue = orders.reduce((sum, order) => {
			if (order.status !== 'Hoàn thành') {
				return sum;
			}
			return sum + order.totalAmount;
		}, 0);

		const statusCount: Record<OrderStatus, number> = {
			'Chờ xử lý': 0,
			'Đang giao': 0,
			'Hoàn thành': 0,
			'Đã hủy': 0,
		};

		orders.forEach((order) => {
			statusCount[order.status] += 1;
		});

		return {
			totalProducts,
			inventoryValue,
			totalOrders,
			revenue,
			statusCount,
		};
	}, [products, orders]);

	const resetProductFilters = useCallback(() => {
		setProductKeyword('');
		setProductCategoryFilter('all');
		setProductStatusFilter('all');
		setProductMinPrice(undefined);
		setProductMaxPrice(undefined);
	}, []);

	const resetOrderFilters = useCallback(() => {
		setOrderKeyword('');
		setOrderStatusFilter('all');
		setOrderDateRange(null);
	}, []);

	const openEditProductModal = useCallback(
		(product: Product) => {
			setEditingProduct(product);
			editProductForm.setFieldsValue({
				name: product.name,
				category: product.category,
				price: product.price,
				quantity: product.quantity,
			});
			setIsEditProductModalVisible(true);
		},
		[editProductForm],
	);

	const closeEditProductModal = useCallback(() => {
		setEditingProduct(null);
		setIsEditProductModalVisible(false);
		editProductForm.resetFields();
	}, [editProductForm]);

	const handleUpdateProduct = useCallback(async () => {
		if (!editingProduct) {
			return;
		}

		const values = await editProductForm.validateFields();
		setProducts((prevProducts) =>
			prevProducts.map((product) => {
				if (product.id !== editingProduct.id) {
					return product;
				}

				return {
					...product,
					name: values.name.trim(),
					category: values.category,
					price: Number(values.price),
					quantity: Number(values.quantity),
				};
			}),
		);
		message.success('Cập nhật sản phẩm thành công');
		closeEditProductModal();
	}, [editingProduct, editProductForm, closeEditProductModal]);

	const handleSelectedProductsChange = useCallback(
		(productIds: number[]) => {
			const currentQuantities = orderForm.getFieldValue('quantities') || {};
			const nextQuantities: Record<string, number> = {};

			productIds.forEach((productId) => {
				const key = String(productId);
				const existingValue = Number(currentQuantities[key]);
				nextQuantities[key] = existingValue > 0 ? existingValue : 1;
			});

			orderForm.setFieldsValue({
				selectedProductIds: productIds,
				quantities: nextQuantities,
			});
		},
		[orderForm],
	);

	const handleCreateOrder = useCallback(async () => {
		const values = await orderForm.validateFields();
		const selectedIds = values.selectedProductIds || [];

		const orderItems: OrderProduct[] = [];
		for (const productId of selectedIds) {
			const product = productLookup.get(productId);
			const quantity = Number(values.quantities?.[String(productId)] || 0);

			if (!product) {
				message.error('Sản phẩm không tồn tại');
				return;
			}
			if (!Number.isInteger(quantity) || quantity <= 0) {
				message.error(`Số lượng đặt không hợp lệ cho ${product.name}`);
				return;
			}
			if (quantity > product.quantity) {
				message.error(`Số lượng đặt vượt tồn kho của ${product.name}`);
				return;
			}

			orderItems.push({
				productId: product.id,
				productName: product.name,
				quantity,
				price: product.price,
			});
		}

		const totalAmount = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
		const newOrder: Order = {
			id: getNextOrderId(orders),
			customerName: values.customerName.trim(),
			phone: values.phone,
			address: values.address.trim(),
			products: orderItems,
			totalAmount,
			status: 'Chờ xử lý',
			createdAt: moment().format('YYYY-MM-DD'),
		};

		setOrders((prevOrders) => [newOrder, ...prevOrders]);
		orderForm.resetFields();
		message.success('Tạo đơn hàng thành công');
	}, [orderForm, orders, productLookup]);

	const handleChangeOrderStatus = useCallback(
		(orderId: string, nextStatus: OrderStatus) => {
			const targetOrder = orders.find((order) => order.id === orderId);
			if (!targetOrder || targetOrder.status === nextStatus) {
				return;
			}

			const wasCompleted = targetOrder.status === 'Hoàn thành';
			const willBeCompleted = nextStatus === 'Hoàn thành';
			const updatedProducts = products.map((product) => ({ ...product }));

			if (!wasCompleted && willBeCompleted) {
				for (const item of targetOrder.products) {
					const foundProduct = updatedProducts.find((product) => product.id === item.productId);
					if (!foundProduct || foundProduct.quantity < item.quantity) {
						message.error(`Tồn kho không đủ để hoàn thành đơn ${targetOrder.id}`);
						return;
					}
					foundProduct.quantity -= item.quantity;
				}
			}

			if (wasCompleted && !willBeCompleted) {
				for (const item of targetOrder.products) {
					const foundProduct = updatedProducts.find((product) => product.id === item.productId);
					if (foundProduct) {
						foundProduct.quantity += item.quantity;
					}
				}
			}

			setProducts(updatedProducts);
			setOrders((prevOrders) =>
				prevOrders.map((order) => {
					if (order.id !== orderId) {
						return order;
					}
					return { ...order, status: nextStatus };
				}),
			);
			message.success('Cập nhật trạng thái đơn hàng thành công');
		},
		[orders, products],
	);

	const productColumns: ColumnsType<Product> = [
		{
			title: 'STT',
			width: 80,
			render: (_, __, index) => {
				const current = Number(productPagination.current || 1);
				const pageSize = Number(productPagination.pageSize || 5);
				return (current - 1) * pageSize + index + 1;
			},
		},
		{
			title: 'Tên sản phẩm',
			dataIndex: 'name',
			key: 'name',
			sorter: (a, b) => a.name.localeCompare(b.name),
		},
		{
			title: 'Danh mục',
			dataIndex: 'category',
			key: 'category',
		},
		{
			title: 'Giá',
			dataIndex: 'price',
			key: 'price',
			render: (price: number) => formatCurrency(price),
			sorter: (a, b) => a.price - b.price,
		},
		{
			title: 'Số lượng tồn kho',
			dataIndex: 'quantity',
			key: 'quantity',
			sorter: (a, b) => a.quantity - b.quantity,
		},
		{
			title: 'Trạng thái',
			key: 'status',
			render: (_, record) => {
				const status = getProductStatus(record.quantity);
				return <Tag color={PRODUCT_STATUS_COLOR[status]}>{status}</Tag>;
			},
		},
		{
			title: 'Thao tác',
			key: 'action',
			render: (_, record) => (
				<Button type='link' onClick={() => openEditProductModal(record)}>
					Sửa
				</Button>
			),
		},
	];

	const orderColumns: ColumnsType<Order> = [
		{
			title: 'Mã đơn hàng',
			dataIndex: 'id',
			key: 'id',
		},
		{
			title: 'Tên khách hàng',
			dataIndex: 'customerName',
			key: 'customerName',
		},
		{
			title: 'Số sản phẩm',
			key: 'productCount',
			render: (_, record) => record.products.reduce((sum, item) => sum + item.quantity, 0),
		},
		{
			title: 'Tổng tiền',
			dataIndex: 'totalAmount',
			key: 'totalAmount',
			render: (value: number) => formatCurrency(value),
			sorter: (a, b) => a.totalAmount - b.totalAmount,
		},
		{
			title: 'Trạng thái',
			key: 'status',
			render: (_, record) => (
				<Space>
					<Tag color={ORDER_STATUS_COLOR[record.status]}>{record.status}</Tag>
					<Select<OrderStatus>
						value={record.status}
						style={{ width: 150 }}
						onChange={(value) => handleChangeOrderStatus(record.id, value)}
					>
						{ORDER_STATUS_OPTIONS.map((status) => (
							<Select.Option key={status} value={status}>
								{status}
							</Select.Option>
						))}
					</Select>
				</Space>
			),
		},
		{
			title: 'Ngày tạo',
			dataIndex: 'createdAt',
			key: 'createdAt',
			render: (value: string) => moment(value).format('DD/MM/YYYY'),
			sorter: (a, b) => moment(a.createdAt).valueOf() - moment(b.createdAt).valueOf(),
		},
		{
			title: 'Thao tác',
			key: 'action',
			render: (_, record) => (
				<Button type='link' onClick={() => setOrderDetail(record)}>
					Xem chi tiết
				</Button>
			),
		},
	];

	return (
		<Space direction='vertical' size={16} style={{ width: '100%' }}>
			<Row gutter={[16, 16]}>
				<Col xs={24} sm={12} lg={6}>
					<Card>
						<Statistic title='Tổng số sản phẩm' value={dashboardStats.totalProducts} />
					</Card>
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<Card>
						<Statistic
							title='Tổng giá trị tồn kho'
							value={dashboardStats.inventoryValue}
							formatter={(value) => formatCurrency(Number(value))}
						/>
					</Card>
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<Card>
						<Statistic title='Tổng số đơn hàng' value={dashboardStats.totalOrders} />
					</Card>
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<Card>
						<Statistic
							title='Doanh thu (Hoàn thành)'
							value={dashboardStats.revenue}
							formatter={(value) => formatCurrency(Number(value))}
						/>
					</Card>
				</Col>
				<Col span={24}>
					<Card title='Thống kê đơn hàng theo trạng thái'>
						<Space direction='vertical' style={{ width: '100%' }}>
							{ORDER_STATUS_OPTIONS.map((status) => {
								const count = dashboardStats.statusCount[status];
								const percent = dashboardStats.totalOrders
									? (count / dashboardStats.totalOrders) * 100
									: 0;

								return (
									<div key={status}>
										<Space style={{ width: '100%', justifyContent: 'space-between' }}>
											<Badge color={ORDER_STATUS_COLOR[status]} text={status} />
											<span>{count} đơn</span>
										</Space>
										<Progress
											percent={Number(percent.toFixed(2))}
											showInfo={false}
											strokeColor={ORDER_STATUS_COLOR[status]}
										/>
									</div>
								);
							})}
						</Space>
					</Card>
				</Col>
			</Row>

			<Card>
				<Tabs activeKey={activeTab} onChange={setActiveTab}>
					<TabPane tab='Quản lý Sản phẩm' key='products'>
						<Space direction='vertical' size={16} style={{ width: '100%' }}>
							<Space wrap>
								<Input.Search
									allowClear
									placeholder='Tìm theo tên sản phẩm'
									value={productKeyword}
									onChange={(event) => setProductKeyword(event.target.value)}
									style={{ width: 240 }}
								/>
								<Select
									value={productCategoryFilter}
									style={{ width: 180 }}
									onChange={(value) => setProductCategoryFilter(value)}
								>
									<Select.Option value='all'>Tất cả danh mục</Select.Option>
									{categories.map((category) => (
										<Select.Option key={category} value={category}>
											{category}
										</Select.Option>
									))}
								</Select>
								<Select<ProductStatus | 'all'>
									value={productStatusFilter}
									style={{ width: 160 }}
									onChange={(value) => setProductStatusFilter(value)}
								>
									<Select.Option value='all'>Tất cả trạng thái</Select.Option>
									<Select.Option value='Còn hàng'>Còn hàng</Select.Option>
									<Select.Option value='Sắp hết'>Sắp hết</Select.Option>
									<Select.Option value='Hết hàng'>Hết hàng</Select.Option>
								</Select>
								<InputNumber
									placeholder='Giá từ'
									value={productMinPrice}
									min={0}
									onChange={(value) => setProductMinPrice(value ?? undefined)}
								/>
								<InputNumber
									placeholder='Giá đến'
									value={productMaxPrice}
									min={0}
									onChange={(value) => setProductMaxPrice(value ?? undefined)}
								/>
								<Button onClick={resetProductFilters}>Đặt lại bộ lọc</Button>
							</Space>

							<Table<Product>
								rowKey='id'
								columns={productColumns}
								dataSource={filteredProducts}
								onChange={(pagination) => setProductPagination(pagination)}
								pagination={{
									current: productPagination.current,
									pageSize: 5,
									total: filteredProducts.length,
									showSizeChanger: false,
								}}
							/>
						</Space>
					</TabPane>

					<TabPane tab='Quản lý Đơn hàng' key='orders'>
						<Row gutter={[16, 16]}>
							<Col xs={24} lg={10}>
								<Card title='Tạo đơn hàng mới'>
									<Form<CreateOrderFormValues> form={orderForm} layout='vertical' preserve={false}>
										<Form.Item
											label='Tên khách hàng'
											name='customerName'
											rules={[
												{ required: true, message: 'Vui lòng nhập tên khách hàng' },
												{ whitespace: true, message: 'Tên khách hàng không được để trống' },
											]}
										>
											<Input placeholder='Nhập tên khách hàng' />
										</Form.Item>

										<Form.Item
											label='Số điện thoại'
											name='phone'
											rules={[
												{ required: true, message: 'Vui lòng nhập số điện thoại' },
												{
													pattern: /^\d{10,11}$/,
													message: 'Số điện thoại phải gồm 10-11 chữ số',
												},
											]}
										>
											<Input placeholder='Nhập số điện thoại' />
										</Form.Item>

										<Form.Item
											label='Địa chỉ'
											name='address'
											rules={[
												{ required: true, message: 'Vui lòng nhập địa chỉ' },
												{ whitespace: true, message: 'Địa chỉ không được để trống' },
											]}
										>
											<Input.TextArea rows={2} placeholder='Nhập địa chỉ giao hàng' />
										</Form.Item>

										<Form.Item
											label='Chọn sản phẩm'
											name='selectedProductIds'
											rules={[{ required: true, message: 'Vui lòng chọn ít nhất 1 sản phẩm' }]}
										>
											<Select<number>
												mode='multiple'
												placeholder='Chọn nhiều sản phẩm'
												onChange={(value) => handleSelectedProductsChange(Array.isArray(value) ? (value as number[]) : [])}
											>
												{products
													.filter((product) => product.quantity > 0)
													.map((product) => (
														<Select.Option key={product.id} value={product.id}>
															{product.name} ({product.quantity} tồn)
														</Select.Option>
													))}
											</Select>
										</Form.Item>

										{selectedProductIds.map((productId: number) => {
											const foundProduct = productLookup.get(productId);
											if (!foundProduct) {
												return null;
											}

											return (
												<Form.Item
													key={productId}
													label={`Số lượng đặt - ${foundProduct.name}`}
													name={['quantities', String(productId)]}
													rules={[
														{ required: true, message: 'Vui lòng nhập số lượng' },
														{
															validator: (_, value) => {
																const quantity = Number(value);
																if (!Number.isInteger(quantity) || quantity <= 0) {
																	return Promise.reject(new Error('Số lượng phải là số nguyên dương'));
																}
																if (quantity > foundProduct.quantity) {
																	return Promise.reject(new Error(`Không đủ tồn kho (tối đa ${foundProduct.quantity})`));
																}
																return Promise.resolve();
															},
														},
													]}
												>
													<InputNumber min={1} max={foundProduct.quantity} style={{ width: '100%' }} />
												</Form.Item>
											);
										})}

										<Form.Item>
											<Button type='primary' onClick={handleCreateOrder}>
												Tạo đơn hàng
											</Button>
										</Form.Item>
									</Form>
								</Card>
							</Col>

							<Col xs={24} lg={14}>
								<Card title='Thông tin đơn hàng đang tạo'>
									<Space direction='vertical' style={{ width: '100%' }}>
										{selectedOrderProducts.length === 0 && <div>Chưa chọn sản phẩm</div>}
										{selectedOrderProducts.map((item) => (
											<Space key={item.productId} style={{ width: '100%', justifyContent: 'space-between' }}>
												<span>
													{item.productName} x {item.quantity}
												</span>
												<span>{formatCurrency(item.price * item.quantity)}</span>
											</Space>
										))}
										<Divider style={{ margin: '8px 0' }} />
										<Statistic
											title='Tổng tiền tạm tính'
											value={orderPreviewTotal}
											formatter={(value) => formatCurrency(Number(value))}
										/>
									</Space>
								</Card>
							</Col>
						</Row>

						<Card style={{ marginTop: 16 }} title='Danh sách đơn hàng'>
							<Space wrap style={{ marginBottom: 16 }}>
								<Input.Search
									allowClear
									placeholder='Tìm theo mã đơn hàng/tên khách hàng'
									value={orderKeyword}
									onChange={(event) => setOrderKeyword(event.target.value)}
									style={{ width: 280 }}
								/>
								<Select<OrderStatus | 'all'>
									value={orderStatusFilter}
									style={{ width: 180 }}
									onChange={(value) => setOrderStatusFilter(value)}
								>
									<Select.Option value='all'>Tất cả trạng thái</Select.Option>
									{ORDER_STATUS_OPTIONS.map((status) => (
										<Select.Option key={status} value={status}>
											{status}
										</Select.Option>
									))}
								</Select>
								<RangePicker
									value={orderDateRange}
									onChange={(dates) => {
										if (dates && dates[0] && dates[1]) {
											setOrderDateRange([dates[0], dates[1]]);
											return;
										}
										setOrderDateRange(null);
									}}
								/>
								<Button onClick={resetOrderFilters}>Đặt lại bộ lọc</Button>
							</Space>

							<Table<Order>
								rowKey='id'
								columns={orderColumns}
								dataSource={filteredOrders}
								pagination={{ pageSize: 5, showSizeChanger: false }}
							/>
						</Card>
					</TabPane>
				</Tabs>
			</Card>

			<Modal
				title='Cập nhật sản phẩm'
				visible={isEditProductModalVisible}
				onCancel={closeEditProductModal}
				onOk={handleUpdateProduct}
				okText='Lưu'
				cancelText='Hủy'
				destroyOnClose
			>
				<Form<ProductFormValues> form={editProductForm} layout='vertical' preserve={false}>
					<Form.Item
						name='name'
						label='Tên sản phẩm'
						rules={[
							{ required: true, message: 'Vui lòng nhập tên sản phẩm' },
							{ whitespace: true, message: 'Tên sản phẩm không được để trống' },
						]}
					>
						<Input placeholder='Nhập tên sản phẩm' />
					</Form.Item>

					<Form.Item
						name='category'
						label='Danh mục'
						rules={[{ required: true, message: 'Vui lòng chọn danh mục' }]}
					>
						<Select placeholder='Chọn danh mục'>
							{categories.map((category) => (
								<Select.Option key={category} value={category}>
									{category}
								</Select.Option>
							))}
						</Select>
					</Form.Item>

					<Form.Item
						name='price'
						label='Giá'
						rules={[
							{ required: true, message: 'Vui lòng nhập giá' },
							{
								validator: (_, value) => {
									const parsedValue = Number(value);
									if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
										return Promise.reject(new Error('Giá phải là số dương'));
									}
									return Promise.resolve();
								},
							},
						]}
					>
						<InputNumber style={{ width: '100%' }} min={1} />
					</Form.Item>

					<Form.Item
						name='quantity'
						label='Số lượng tồn kho'
						rules={[
							{ required: true, message: 'Vui lòng nhập số lượng tồn kho' },
							{
								validator: (_, value) => {
									const parsedValue = Number(value);
									if (!Number.isInteger(parsedValue) || parsedValue < 0) {
										return Promise.reject(new Error('Số lượng phải là số nguyên >= 0'));
									}
									return Promise.resolve();
								},
							},
						]}
					>
						<InputNumber style={{ width: '100%' }} min={0} precision={0} />
					</Form.Item>
				</Form>
			</Modal>

			<Modal
				title={`Chi tiết đơn hàng ${orderDetail?.id || ''}`}
				visible={Boolean(orderDetail)}
				onCancel={() => setOrderDetail(null)}
				footer={[
					<Button key='close' onClick={() => setOrderDetail(null)}>
						Đóng
					</Button>,
				]}
				width={780}
			>
				{orderDetail && (
					<Space direction='vertical' style={{ width: '100%' }} size={12}>
						<Row gutter={[16, 8]}>
							<Col span={12}>
								<b>Khách hàng:</b> {orderDetail.customerName}
							</Col>
							<Col span={12}>
								<b>Số điện thoại:</b> {orderDetail.phone}
							</Col>
							<Col span={12}>
								<b>Ngày tạo:</b> {moment(orderDetail.createdAt).format('DD/MM/YYYY')}
							</Col>
							<Col span={12}>
								<b>Trạng thái:</b>{' '}
								<Tag color={ORDER_STATUS_COLOR[orderDetail.status]}>{orderDetail.status}</Tag>
							</Col>
							<Col span={24}>
								<b>Địa chỉ:</b> {orderDetail.address}
							</Col>
						</Row>

						<Table<OrderProduct>
							rowKey='productId'
							pagination={false}
							dataSource={orderDetail.products}
							columns={[
								{
									title: 'Sản phẩm',
									dataIndex: 'productName',
									key: 'productName',
								},
								{
									title: 'Số lượng',
									dataIndex: 'quantity',
									key: 'quantity',
								},
								{
									title: 'Đơn giá',
									dataIndex: 'price',
									key: 'price',
									render: (value: number) => formatCurrency(value),
								},
								{
									title: 'Thành tiền',
									key: 'amount',
									render: (_, item) => formatCurrency(item.price * item.quantity),
								},
							]}
						/>

						<Statistic
							title='Tổng tiền đơn hàng'
							value={orderDetail.totalAmount}
							formatter={(value) => formatCurrency(Number(value))}
						/>
					</Space>
				)}
			</Modal>
		</Space>
	);
};

export default ProductManagement;
