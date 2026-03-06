import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Space, Table, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';

type Product = {
	id: number;
	name: string;
	price: number;
	quantity: number;
};

type ProductFormValues = {
	name: string;
	price: number;
	quantity: number;
};

const initialProducts: Product[] = [
	{ id: 1, name: 'Laptop Dell XPS 13', price: 25000000, quantity: 10 },
	{ id: 2, name: 'iPhone 15 Pro Max', price: 30000000, quantity: 15 },
	{ id: 3, name: 'Samsung Galaxy S24', price: 22000000, quantity: 20 },
	{ id: 4, name: 'iPad Air M2', price: 18000000, quantity: 12 },
	{ id: 5, name: 'MacBook Air M3', price: 28000000, quantity: 8 },
];

const formatCurrency = (value: number) => `${value.toLocaleString('vi-VN')} VND`;

const QuanLySanPham = () => {
	const [products, setProducts] = useState<Product[]>(initialProducts);
	const [keyword, setKeyword] = useState('');
	const [isModalOpen, setIsModalOpen] = useState(false);
	const [form] = Form.useForm<ProductFormValues>();

	const filteredProducts = useMemo(() => {
		const normalizedKeyword = keyword.trim().toLowerCase();

		if (!normalizedKeyword) {
			return products;
		}

		return products.filter((product) => product.name.toLowerCase().includes(normalizedKeyword));
	}, [products, keyword]);

	const getNextId = () => {
		if (!products.length) {
			return 1;
		}

		return Math.max(...products.map((product) => product.id)) + 1;
	};

	const handleDelete = (id: number) => {
		setProducts((prevProducts) => prevProducts.filter((product) => product.id !== id));
		message.success('Xoa san pham thanh cong');
	};

	const handleCreate = async () => {
		const values = await form.validateFields();
		const newProduct: Product = {
			id: getNextId(),
			name: values.name.trim(),
			price: Number(values.price),
			quantity: Number(values.quantity),
		};

		setProducts((prevProducts) => [...prevProducts, newProduct]);
		message.success('Them san pham thanh cong');
		setIsModalOpen(false);
		form.resetFields();
	};

	const closeModal = () => {
		setIsModalOpen(false);
		form.resetFields();
	};

	const columns: ColumnsType<Product> = [
		{
			title: 'STT',
			width: 80,
			render: (_, __, index) => index + 1,
		},
		{
			title: 'Ten san pham',
			dataIndex: 'name',
			key: 'name',
		},
		{
			title: 'Gia',
			dataIndex: 'price',
			key: 'price',
			render: (price: number) => formatCurrency(price),
		},
		{
			title: 'So luong',
			dataIndex: 'quantity',
			key: 'quantity',
		},
		{
			title: 'Thao tac',
			key: 'action',
			render: (_, record) => (
				<Space>
					<Popconfirm
						title='Ban co chac chan muon xoa san pham nay?'
						onConfirm={() => handleDelete(record.id)}
						okText='Dong y'
						cancelText='Huy'
					>
						<Button danger type='link'>
							Xoa
						</Button>
					</Popconfirm>
				</Space>
			),
		},
	];

	return (
		<Card title='Quan ly san pham'>
			<Space direction='vertical' size={16} style={{ width: '100%' }}>
				<Space style={{ width: '100%', justifyContent: 'space-between' }} wrap>
					<Input.Search
						allowClear
						placeholder='Tim kiem theo ten san pham'
						value={keyword}
						onChange={(event) => setKeyword(event.target.value)}
						style={{ maxWidth: 360 }}
					/>
					<Button type='primary' onClick={() => setIsModalOpen(true)}>
						Them san pham
					</Button>
				</Space>

				<Table<Product>
					rowKey='id'
					columns={columns}
					dataSource={filteredProducts}
					pagination={false}
				/>
			</Space>

			<Modal
				title='Them san pham moi'
				visible={isModalOpen}
				onOk={handleCreate}
				onCancel={closeModal}
				okText='Them'
				cancelText='Huy'
				destroyOnClose
			>
				<Form<ProductFormValues> form={form} layout='vertical' preserve={false}>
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
						name='price'
						label='Gia'
						rules={[
							{ required: true, message: 'Vui long nhap gia' },
							{
								validator: (_, value) => {
									if (typeof value !== 'number' || value <= 0) {
										return Promise.reject(new Error('Gia phai la so duong'));
									}

									return Promise.resolve();
								},
							},
						]}
					>
						<InputNumber
							placeholder='Nhap gia san pham'
							style={{ width: '100%' }}
							min={1}
						/>
					</Form.Item>

					<Form.Item
						name='quantity'
						label='So luong'
						rules={[
							{ required: true, message: 'Vui long nhap so luong' },
							{
								validator: (_, value) => {
									if (typeof value !== 'number' || value <= 0 || !Number.isInteger(value)) {
										return Promise.reject(new Error('So luong phai la so nguyen duong'));
									}

									return Promise.resolve();
								},
							},
						]}
					>
						<InputNumber
							placeholder='Nhap so luong'
							style={{ width: '100%' }}
							min={1}
							precision={0}
						/>
					</Form.Item>
				</Form>
			</Modal>
		</Card>
	);
};

export default QuanLySanPham;
