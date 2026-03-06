import { Button, Card, Form, InputNumber, Space, Table, Tag, message } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useMemo, useState } from 'react';

type RandomNumberRecord = {
	id: number;
	value: number;
	createdAt: string;
};

type GenerateFormValues = {
	min: number;
	max: number;
	count: number;
};

const RandomNumberPage = () => {
	const [records, setRecords] = useState<RandomNumberRecord[]>([]);
	const [form] = Form.useForm<GenerateFormValues>();

	const columns: ColumnsType<RandomNumberRecord> = [
		{
			title: 'STT',
			width: 80,
			render: (_, __, index) => index + 1,
		},
		{
			title: 'Giá trị',
			dataIndex: 'value',
			key: 'value',
			render: (value: number) => <Tag color='blue'>{value}</Tag>,
		},
		{
			title: 'Thời gian tạo',
			dataIndex: 'createdAt',
			key: 'createdAt',
		},
	];

	const summary = useMemo(() => {
		if (!records.length) {
			return {
				total: 0,
				min: 0,
				max: 0,
				average: 0,
			};
		}

		const values = records.map((item) => item.value);
		const total = values.length;
		const min = Math.min(...values);
		const max = Math.max(...values);
		const average = values.reduce((sum, item) => sum + item, 0) / total;

		return {
			total,
			min,
			max,
			average,
		};
	}, [records]);

	const handleGenerate = async () => {
		const values = await form.validateFields();
		const min = Number(values.min);
		const max = Number(values.max);
		const count = Number(values.count);

		if (min >= max) {
			message.warning('Giá trị nhỏ nhất phải bé hơn giá trị lớn nhất');
			return;
		}

		const createdAt = new Date().toLocaleString('vi-VN');
		const nextRecords: RandomNumberRecord[] = Array.from({ length: count }).map((_, index) => ({
			id: Date.now() + index,
			value: Math.floor(Math.random() * (max - min + 1)) + min,
			createdAt,
		}));

		setRecords(nextRecords);
		message.success('Đã tạo danh sách số ngẫu nhiên');
	};

	const handleReset = () => {
		setRecords([]);
		form.resetFields();
		message.info('Đã xóa dữ liệu');
	};

	return (
		<Card title='Random Number' bordered>
			<Space direction='vertical' size={16} style={{ width: '100%' }}>
				<Form<GenerateFormValues>
					form={form}
					layout='inline'
					initialValues={{ min: 1, max: 100, count: 10 }}
				>
					<Form.Item
						label='Từ'
						name='min'
						rules={[{ required: true, message: 'Nhập giá trị nhỏ nhất' }]}
					>
						<InputNumber precision={0} />
					</Form.Item>
					<Form.Item
						label='Đến'
						name='max'
						rules={[{ required: true, message: 'Nhập giá trị lớn nhất' }]}
					>
						<InputNumber precision={0} />
					</Form.Item>
					<Form.Item
						label='Số lượng'
						name='count'
						rules={[
							{ required: true, message: 'Nhập số lượng cần tạo' },
							{
								validator: (_, value) => {
									const parsed = Number(value);
									if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 100) {
										return Promise.reject(new Error('Số lượng phải là số nguyên từ 1 đến 100'));
									}
									return Promise.resolve();
								},
							},
						]}
					>
						<InputNumber precision={0} />
					</Form.Item>
					<Form.Item>
						<Space>
							<Button type='primary' onClick={handleGenerate}>
								Tạo số ngẫu nhiên
							</Button>
							<Button onClick={handleReset}>Xóa dữ liệu</Button>
						</Space>
					</Form.Item>
				</Form>

				<Space>
					<Tag color='blue'>Tổng: {summary.total}</Tag>
					<Tag color='cyan'>Nhỏ nhất: {summary.min}</Tag>
					<Tag color='purple'>Lớn nhất: {summary.max}</Tag>
					<Tag color='geekblue'>Trung bình: {summary.average.toFixed(2)}</Tag>
				</Space>

				<Table<RandomNumberRecord>
					rowKey='id'
					dataSource={records}
					columns={columns}
					pagination={{ pageSize: 10, showSizeChanger: false }}
					locale={{ emptyText: 'Chưa có dữ liệu, hãy tạo số ngẫu nhiên' }}
				/>
			</Space>
		</Card>
	);
};

export default RandomNumberPage;