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

type ProductStatus = 'Con hang' | 'Sap het' | 'Het hang';
type OrderStatus = 'Cho xu ly' | 'Dang giao' | 'Hoan thanh' | 'Da huy';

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

const ORDER_STATUS_OPTIONS: OrderStatus[] = ['Cho xu ly', 'Dang giao', 'Hoan thanh', 'Da huy'];

const initialProducts: Product[] = [
	{ id: 1, name: 'Laptop Dell XPS 13', category: 'Laptop', price: 25000000, quantity: 15 },
	{ id: 2, name: 'iPhone 15 Pro Max', category: 'Dien thoai', price: 30000000, quantity: 8 },
	{ id: 3, name: 'Samsung Galaxy S24', category: 'Dien thoai', price: 22000000, quantity: 20 },
	{ id: 4, name: 'iPad Air M2', category: 'May tinh bang', price: 18000000, quantity: 5 },
	{ id: 5, name: 'MacBook Air M3', category: 'Laptop', price: 28000000, quantity: 12 },
	{ id: 6, name: 'AirPods Pro 2', category: 'Phu kien', price: 6000000, quantity: 0 },
	{ id: 7, name: 'Samsung Galaxy Tab S9', category: 'May tinh bang', price: 15000000, quantity: 7 },
	{ id: 8, name: 'Logitech MX Master 3', category: 'Phu kien', price: 2500000, quantity: 25 },
];

const initialOrders: Order[] = [
	{
		id: 'DH001',
		customerName: 'Nguyen Van A',
		phone: '0912345678',
		address: '123 Nguyen Hue, Q1, TP.HCM',
		products: [{ productId: 1, productName: 'Laptop Dell XPS 13', quantity: 1, price: 25000000 }],
		totalAmount: 25000000,
		status: 'Cho xu ly',
		createdAt: '2024-01-15',
	},
];

const formatCurrency = (value: number) => `${value.toLocaleString('vi-VN')} VND`;

const getProductStatus = (quantity: number): ProductStatus => {
	if (quantity === 0) {
		return 'Het hang';
	}
	if (quantity <= 10) {
		return 'Sap het';
	}
	return 'Con hang';
};

const PRODUCT_STATUS_COLOR: Record<ProductStatus, string> = {
	'Con hang': 'green',
	'Sap het': 'orange',
	'Het hang': 'red',
};

const ORDER_STATUS_COLOR: Record<OrderStatus, string> = {
	'Cho xu ly': 'gold',
	'Dang giao': 'blue',
	'Hoan thanh': 'green',
	'Da huy': 'red',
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
			message.warning('Khong the doc du lieu localStorage, su dung du lieu mac dinh');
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
			if (order.status !== 'Hoan thanh') {
				return sum;
			}
			return sum + order.totalAmount;
		}, 0);

		const statusCount: Record<OrderStatus, number> = {
			'Cho xu ly': 0,
			'Dang giao': 0,
			'Hoan thanh': 0,
			'Da huy': 0,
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
		message.success('Cap nhat san pham thanh cong');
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
				message.error('San pham khong ton tai');
				return;
			}
			if (!Number.isInteger(quantity) || quantity <= 0) {
				message.error(`So luong dat khong hop le cho ${product.name}`);
				return;
			}
			if (quantity > product.quantity) {
				message.error(`So luong dat vuot ton kho cua ${product.name}`);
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
			status: 'Cho xu ly',
			createdAt: moment().format('YYYY-MM-DD'),
		};

		setOrders((prevOrders) => [newOrder, ...prevOrders]);
		orderForm.resetFields();
		message.success('Tao don hang thanh cong');
	}, [orderForm, orders, productLookup]);

	const handleChangeOrderStatus = useCallback(
		(orderId: string, nextStatus: OrderStatus) => {
			const targetOrder = orders.find((order) => order.id === orderId);
			if (!targetOrder || targetOrder.status === nextStatus) {
				return;
			}

			const wasCompleted = targetOrder.status === 'Hoan thanh';
			const willBeCompleted = nextStatus === 'Hoan thanh';
			const updatedProducts = products.map((product) => ({ ...product }));

			if (!wasCompleted && willBeCompleted) {
				for (const item of targetOrder.products) {
					const foundProduct = updatedProducts.find((product) => product.id === item.productId);
					if (!foundProduct || foundProduct.quantity < item.quantity) {
						message.error(`Ton kho khong du de hoan thanh don ${targetOrder.id}`);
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
			message.success('Cap nhat trang thai don hang thanh cong');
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
			title: 'Ten san pham',
			dataIndex: 'name',
			key: 'name',
			sorter: (a, b) => a.name.localeCompare(b.name),
		},
		{
			title: 'Danh muc',
			dataIndex: 'category',
			key: 'category',
		},
		{
			title: 'Gia',
			dataIndex: 'price',
			key: 'price',
			render: (price: number) => formatCurrency(price),
			sorter: (a, b) => a.price - b.price,
		},
		{
			title: 'So luong ton kho',
			dataIndex: 'quantity',
			key: 'quantity',
			sorter: (a, b) => a.quantity - b.quantity,
		},
		{
			title: 'Trang thai',
			key: 'status',
			render: (_, record) => {
				const status = getProductStatus(record.quantity);
				return <Tag color={PRODUCT_STATUS_COLOR[status]}>{status}</Tag>;
			},
		},
		{
			title: 'Thao tac',
			key: 'action',
			render: (_, record) => (
				<Button type='link' onClick={() => openEditProductModal(record)}>
					Sua
				</Button>
			),
		},
	];

	const orderColumns: ColumnsType<Order> = [
		{
			title: 'Ma don hang',
			dataIndex: 'id',
			key: 'id',
		},
		{
			title: 'Ten khach hang',
			dataIndex: 'customerName',
			key: 'customerName',
		},
		{
			title: 'So san pham',
			key: 'productCount',
			render: (_, record) => record.products.reduce((sum, item) => sum + item.quantity, 0),
		},
		{
			title: 'Tong tien',
			dataIndex: 'totalAmount',
			key: 'totalAmount',
			render: (value: number) => formatCurrency(value),
			sorter: (a, b) => a.totalAmount - b.totalAmount,
		},
		{
			title: 'Trang thai',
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
			title: 'Ngay tao',
			dataIndex: 'createdAt',
			key: 'createdAt',
			render: (value: string) => moment(value).format('DD/MM/YYYY'),
			sorter: (a, b) => moment(a.createdAt).valueOf() - moment(b.createdAt).valueOf(),
		},
		{
			title: 'Thao tac',
			key: 'action',
			render: (_, record) => (
				<Button type='link' onClick={() => setOrderDetail(record)}>
					Xem chi tiet
				</Button>
			),
		},
	];

	return (
		<Space direction='vertical' size={16} style={{ width: '100%' }}>
			<Row gutter={[16, 16]}>
				<Col xs={24} sm={12} lg={6}>
					<Card>
						<Statistic title='Tong so san pham' value={dashboardStats.totalProducts} />
					</Card>
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<Card>
						<Statistic
							title='Tong gia tri ton kho'
							value={dashboardStats.inventoryValue}
							formatter={(value) => formatCurrency(Number(value))}
						/>
					</Card>
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<Card>
						<Statistic title='Tong so don hang' value={dashboardStats.totalOrders} />
					</Card>
				</Col>
				<Col xs={24} sm={12} lg={6}>
					<Card>
						<Statistic
							title='Doanh thu (Hoan thanh)'
							value={dashboardStats.revenue}
							formatter={(value) => formatCurrency(Number(value))}
						/>
					</Card>
				</Col>
				<Col span={24}>
					<Card title='Thong ke don hang theo trang thai'>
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
											<span>{count} don</span>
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
					<TabPane tab='Quan ly San pham' key='products'>
						<Space direction='vertical' size={16} style={{ width: '100%' }}>
							<Space wrap>
								<Input.Search
									allowClear
									placeholder='Tim theo ten san pham'
									value={productKeyword}
									onChange={(event) => setProductKeyword(event.target.value)}
									style={{ width: 240 }}
								/>
								<Select
									value={productCategoryFilter}
									style={{ width: 180 }}
									onChange={(value) => setProductCategoryFilter(value)}
								>
									<Select.Option value='all'>Tat ca danh muc</Select.Option>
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
									<Select.Option value='all'>Tat ca trang thai</Select.Option>
									<Select.Option value='Con hang'>Con hang</Select.Option>
									<Select.Option value='Sap het'>Sap het</Select.Option>
									<Select.Option value='Het hang'>Het hang</Select.Option>
								</Select>
								<InputNumber
									placeholder='Gia tu'
									value={productMinPrice}
									min={0}
									onChange={(value) => setProductMinPrice(value ?? undefined)}
								/>
								<InputNumber
									placeholder='Gia den'
									value={productMaxPrice}
									min={0}
									onChange={(value) => setProductMaxPrice(value ?? undefined)}
								/>
								<Button onClick={resetProductFilters}>Dat lai bo loc</Button>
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

					<TabPane tab='Quan ly Don hang' key='orders'>
						<Row gutter={[16, 16]}>
							<Col xs={24} lg={10}>
								<Card title='Tao don hang moi'>
									<Form<CreateOrderFormValues> form={orderForm} layout='vertical' preserve={false}>
										<Form.Item
											label='Ten khach hang'
											name='customerName'
											rules={[
												{ required: true, message: 'Vui long nhap ten khach hang' },
												{ whitespace: true, message: 'Ten khach hang khong duoc de trong' },
											]}
										>
											<Input placeholder='Nhap ten khach hang' />
										</Form.Item>

										<Form.Item
											label='So dien thoai'
											name='phone'
											rules={[
												{ required: true, message: 'Vui long nhap so dien thoai' },
												{
													pattern: /^\d{10,11}$/,
													message: 'So dien thoai phai gom 10-11 chu so',
												},
											]}
										>
											<Input placeholder='Nhap so dien thoai' />
										</Form.Item>

										<Form.Item
											label='Dia chi'
											name='address'
											rules={[
												{ required: true, message: 'Vui long nhap dia chi' },
												{ whitespace: true, message: 'Dia chi khong duoc de trong' },
											]}
										>
											<Input.TextArea rows={2} placeholder='Nhap dia chi giao hang' />
										</Form.Item>

										<Form.Item
											label='Chon san pham'
											name='selectedProductIds'
											rules={[{ required: true, message: 'Vui long chon it nhat 1 san pham' }]}
										>
											<Select<number>
												mode='multiple'
												placeholder='Chon nhieu san pham'
												onChange={(value) => handleSelectedProductsChange(Array.isArray(value) ? (value as number[]) : [])}
											>
												{products
													.filter((product) => product.quantity > 0)
													.map((product) => (
														<Select.Option key={product.id} value={product.id}>
															{product.name} ({product.quantity} ton)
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
													label={`So luong dat - ${foundProduct.name}`}
													name={['quantities', String(productId)]}
													rules={[
														{ required: true, message: 'Vui long nhap so luong' },
														{
															validator: (_, value) => {
																const quantity = Number(value);
																if (!Number.isInteger(quantity) || quantity <= 0) {
																	return Promise.reject(new Error('So luong phai la so nguyen duong'));
																}
																if (quantity > foundProduct.quantity) {
																	return Promise.reject(new Error(`Khong du ton kho (toi da ${foundProduct.quantity})`));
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
												Tao don hang
											</Button>
										</Form.Item>
									</Form>
								</Card>
							</Col>

							<Col xs={24} lg={14}>
								<Card title='Thong tin don hang dang tao'>
									<Space direction='vertical' style={{ width: '100%' }}>
										{selectedOrderProducts.length === 0 && <div>Chua chon san pham</div>}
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
											title='Tong tien tam tinh'
											value={orderPreviewTotal}
											formatter={(value) => formatCurrency(Number(value))}
										/>
									</Space>
								</Card>
							</Col>
						</Row>

						<Card style={{ marginTop: 16 }} title='Danh sach don hang'>
							<Space wrap style={{ marginBottom: 16 }}>
								<Input.Search
									allowClear
									placeholder='Tim theo ma don hang/ten khach hang'
									value={orderKeyword}
									onChange={(event) => setOrderKeyword(event.target.value)}
									style={{ width: 280 }}
								/>
								<Select<OrderStatus | 'all'>
									value={orderStatusFilter}
									style={{ width: 180 }}
									onChange={(value) => setOrderStatusFilter(value)}
								>
									<Select.Option value='all'>Tat ca trang thai</Select.Option>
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
								<Button onClick={resetOrderFilters}>Dat lai bo loc</Button>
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
				title='Cap nhat san pham'
				visible={isEditProductModalVisible}
				onCancel={closeEditProductModal}
				onOk={handleUpdateProduct}
				okText='Luu'
				cancelText='Huy'
				destroyOnClose
			>
				<Form<ProductFormValues> form={editProductForm} layout='vertical' preserve={false}>
					<Form.Item
						name='name'
						label='Ten san pham'
						rules={[
							{ required: true, message: 'Vui long nhap ten san pham' },
							{ whitespace: true, message: 'Ten san pham khong duoc de trong' },
						]}
					>
						<Input placeholder='Nhap ten san pham' />
					</Form.Item>

					<Form.Item
						name='category'
						label='Danh muc'
						rules={[{ required: true, message: 'Vui long chon danh muc' }]}
					>
						<Select placeholder='Chon danh muc'>
							{categories.map((category) => (
								<Select.Option key={category} value={category}>
									{category}
								</Select.Option>
							))}
						</Select>
					</Form.Item>

					<Form.Item
						name='price'
						label='Gia'
						rules={[
							{ required: true, message: 'Vui long nhap gia' },
							{
								validator: (_, value) => {
									const parsedValue = Number(value);
									if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
										return Promise.reject(new Error('Gia phai la so duong'));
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
						label='So luong ton kho'
						rules={[
							{ required: true, message: 'Vui long nhap so luong ton kho' },
							{
								validator: (_, value) => {
									const parsedValue = Number(value);
									if (!Number.isInteger(parsedValue) || parsedValue < 0) {
										return Promise.reject(new Error('So luong phai la so nguyen >= 0'));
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
				title={`Chi tiet don hang ${orderDetail?.id || ''}`}
				visible={Boolean(orderDetail)}
				onCancel={() => setOrderDetail(null)}
				footer={[
					<Button key='close' onClick={() => setOrderDetail(null)}>
						Dong
					</Button>,
				]}
				width={780}
			>
				{orderDetail && (
					<Space direction='vertical' style={{ width: '100%' }} size={12}>
						<Row gutter={[16, 8]}>
							<Col span={12}>
								<b>Khach hang:</b> {orderDetail.customerName}
							</Col>
							<Col span={12}>
								<b>So dien thoai:</b> {orderDetail.phone}
							</Col>
							<Col span={12}>
								<b>Ngay tao:</b> {moment(orderDetail.createdAt).format('DD/MM/YYYY')}
							</Col>
							<Col span={12}>
								<b>Trang thai:</b>{' '}
								<Tag color={ORDER_STATUS_COLOR[orderDetail.status]}>{orderDetail.status}</Tag>
							</Col>
							<Col span={24}>
								<b>Dia chi:</b> {orderDetail.address}
							</Col>
						</Row>

						<Table<OrderProduct>
							rowKey='productId'
							pagination={false}
							dataSource={orderDetail.products}
							columns={[
								{
									title: 'San pham',
									dataIndex: 'productName',
									key: 'productName',
								},
								{
									title: 'So luong',
									dataIndex: 'quantity',
									key: 'quantity',
								},
								{
									title: 'Don gia',
									dataIndex: 'price',
									key: 'price',
									render: (value: number) => formatCurrency(value),
								},
								{
									title: 'Thanh tien',
									key: 'amount',
									render: (_, item) => formatCurrency(item.price * item.quantity),
								},
							]}
						/>

						<Statistic
							title='Tong tien don hang'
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
