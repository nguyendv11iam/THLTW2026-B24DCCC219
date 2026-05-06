import { Button, Card, Col, DatePicker, Form, Input, Modal, Popconfirm, Row, Select, Space, Statistic, Table, Tabs, Tag, message } from 'antd';
import type { DropResult } from 'react-beautiful-dnd';
import { DragDropContext, Draggable, Droppable } from 'react-beautiful-dnd';
import moment from 'moment';
import { useEffect, useMemo, useState } from 'react';

const STATUS = ['Cần làm', 'Đang làm', 'Hoàn thành'] as const;
const PRIORITY = ['Cao', 'Trung bình', 'Thấp'] as const;
const STORAGE_KEY = 'task-tracker-data';

type Status = typeof STATUS[number];
type Priority = typeof PRIORITY[number];
type Task = { id: number; title: string; description: string; deadline: string; priority: Priority; status: Status };

const sampleTasks: Task[] = [
	{ id: 1, title: 'Làm slide báo cáo', description: 'Chuẩn bị slide cho buổi họp nhóm', deadline: '2026-05-07', priority: 'Cao', status: 'Cần làm' },
	{ id: 2, title: 'Code giao diện', description: 'Hoàn thiện giao diện trang chủ', deadline: '2026-05-08', priority: 'Trung bình', status: 'Đang làm' },
	{ id: 3, title: 'Viết tài liệu', description: 'Ghi lại cách chạy project', deadline: '2026-05-10', priority: 'Thấp', status: 'Cần làm' },
	{ id: 4, title: 'Sửa bug đăng nhập', description: 'Kiểm tra validate form', deadline: '2026-05-05', priority: 'Cao', status: 'Hoàn thành' },
];

const loadTasks = () => {
	if (typeof window === 'undefined') return sampleTasks;
	try {
		return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null') || sampleTasks;
	} catch {
		return sampleTasks;
	}
};

const priorityColor = (value: Priority) => (value === 'Cao' ? 'red' : value === 'Trung bình' ? 'gold' : 'green');
const statusColor = (value: Status) => (value === 'Hoàn thành' ? 'green' : value === 'Đang làm' ? 'blue' : 'orange');

const TheoDoiCongViec = () => {
	const [tasks, setTasks] = useState<Task[]>(loadTasks);
	const [form] = Form.useForm();
	const [open, setOpen] = useState(false);
	const [editing, setEditing] = useState<Task | null>(null);
	const [keyword, setKeyword] = useState('');
	const [statusFilter, setStatusFilter] = useState('');

	useEffect(() => {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
	}, [tasks]);

	const totalTasks = tasks.length;
	const doneTasks = tasks.filter((i) => i.status === 'Hoàn thành').length;
	const overdueTasks = tasks.filter((i) => i.status !== 'Hoàn thành' && moment(i.deadline).isBefore(moment(), 'day')).length;

	const kanbanData = useMemo(
		() =>
			STATUS.reduce((acc, status) => {
				acc[status] = tasks.filter((i) => i.status === status);
				return acc;
			}, {} as Record<Status, Task[]>),
		[tasks],
	);

	const filteredTasks = useMemo(
		() =>
			tasks.filter(
				(i) =>
					(!keyword || i.title.toLowerCase().includes(keyword.toLowerCase())) &&
					(!statusFilter || i.status === statusFilter),
			),
		[tasks, keyword, statusFilter],
	);

	const openForm = (task?: Task) => {
		setEditing(task || null);
		form.setFieldsValue(
			task ? { ...task, deadline: moment(task.deadline) } : { title: '', description: '', deadline: moment().add(1, 'day'), priority: 'Trung bình' },
		);
		setOpen(true);
	};

	const closeForm = () => {
		setOpen(false);
		setEditing(null);
		form.resetFields();
	};

	const saveTask = (values: any) => {
		const nextTask: Task = {
			id: editing?.id || Date.now(),
			title: values.title.trim(),
			description: values.description || '',
			deadline: values.deadline.format('YYYY-MM-DD'),
			priority: values.priority,
			status: editing?.status || 'Cần làm',
		};
		setTasks(editing ? tasks.map((i) => (i.id === editing.id ? nextTask : i)) : [nextTask, ...tasks]);
		closeForm();
		message.success(editing ? 'Đã cập nhật task' : 'Đã thêm task');
	};

	const onDragEnd = (result: DropResult) => {
		if (!result.destination) return;
		const sourceStatus = result.source.droppableId as Status;
		const destStatus = result.destination.droppableId as Status;
		const lists = STATUS.reduce((acc, status) => {
			acc[status] = [...kanbanData[status]];
			return acc;
		}, {} as Record<Status, Task[]>);
		const sourceList = [...lists[sourceStatus]];
		const destList = sourceStatus === destStatus ? sourceList : [...lists[destStatus]];
		const [moved] = sourceList.splice(result.source.index, 1);
		destList.splice(result.destination.index, 0, { ...moved, status: destStatus });
		setTasks(
			STATUS.flatMap((status) => {
				if (sourceStatus === destStatus) return status === sourceStatus ? sourceList : lists[status];
				if (status === sourceStatus) return sourceList;
				if (status === destStatus) return destList;
				return lists[status];
			}),
		);
	};

	return (
		<>
			<Tabs defaultActiveKey="dashboard">
				<Tabs.TabPane tab="Dashboard" key="dashboard">
					<Row gutter={[16, 16]}>
						{[
							['Tổng số task', totalTasks],
							['Task hoàn thành', doneTasks],
							['Task quá hạn', overdueTasks],
						].map(([title, value]) => (
							<Col xs={24} md={8} key={title}>
								<Card>
									<Statistic title={title} value={value as number} />
								</Card>
							</Col>
						))}
					</Row>
				</Tabs.TabPane>

				<Tabs.TabPane tab="Kanban Board" key="kanban">
					<Space style={{ marginBottom: 16 }}>
						<Button type="primary" onClick={() => openForm()}>
							Thêm task
						</Button>
					</Space>
					<DragDropContext onDragEnd={onDragEnd}>
						<Row gutter={[16, 16]}>
							{STATUS.map((status) => (
								<Col xs={24} md={8} key={status}>
									<Card title={status}>
										<Droppable droppableId={status}>
											{(provided) => (
												<div ref={provided.innerRef} {...provided.droppableProps} style={{ minHeight: 320 }}>
													{kanbanData[status].map((task, index) => (
														<Draggable draggableId={String(task.id)} index={index} key={task.id}>
															{(dragProvided) => (
																<div
																	ref={dragProvided.innerRef}
																	{...dragProvided.draggableProps}
																	{...dragProvided.dragHandleProps}
																	style={{ marginBottom: 12, ...dragProvided.draggableProps.style }}
																>
																	<Card size="small">
																		<div style={{ fontWeight: 600, marginBottom: 8 }}>{task.title}</div>
																		<div style={{ marginBottom: 8 }}>{task.description}</div>
																		<Space wrap>
																			<Tag color={priorityColor(task.priority)}>{task.priority}</Tag>
																			<Tag>{task.deadline}</Tag>
																			<a onClick={() => openForm(task)}>Sửa</a>
																		</Space>
																	</Card>
																</div>
															)}
														</Draggable>
													))}
													{provided.placeholder}
												</div>
											)}
										</Droppable>
									</Card>
								</Col>
							))}
						</Row>
					</DragDropContext>
				</Tabs.TabPane>

				<Tabs.TabPane tab="Danh sách task" key="list">
					<Space wrap style={{ marginBottom: 16 }}>
						<Input.Search placeholder="Tìm theo tên task" onChange={(e) => setKeyword(e.target.value)} style={{ width: 220 }} />
						<Select
							allowClear
							placeholder="Lọc theo trạng thái"
							style={{ width: 180 }}
							onChange={(v) => setStatusFilter(v || '')}
							options={STATUS.map((i) => ({ value: i, label: i }))}
						/>
						<Button type="primary" onClick={() => openForm()}>
							Thêm task
						</Button>
					</Space>
					<Table
						rowKey="id"
						dataSource={filteredTasks}
						pagination={{ pageSize: 5 }}
						columns={[
							{ title: 'Tên task', dataIndex: 'title' },
							{ title: 'Mô tả', dataIndex: 'description' },
							{ title: 'Deadline', dataIndex: 'deadline', sorter: (a: Task, b: Task) => +moment(a.deadline) - +moment(b.deadline) },
							{ title: 'Ưu tiên', dataIndex: 'priority', render: (v: Priority) => <Tag color={priorityColor(v)}>{v}</Tag> },
							{ title: 'Trạng thái', dataIndex: 'status', render: (v: Status) => <Tag color={statusColor(v)}>{v}</Tag> },
							{
								title: 'Thao tác',
								render: (_, record: Task) => (
									<Space>
										<a onClick={() => openForm(record)}>Sửa</a>
										<Popconfirm title="Xóa task này?" onConfirm={() => setTasks(tasks.filter((i) => i.id !== record.id))}>
											<a>Xóa</a>
										</Popconfirm>
									</Space>
								),
							},
						]}
					/>
				</Tabs.TabPane>
			</Tabs>

			<Modal visible={open} title={editing ? 'Chỉnh sửa task' : 'Thêm task'} onCancel={closeForm} onOk={() => form.submit()}>
				<Form form={form} layout="vertical" onFinish={saveTask}>
					<Form.Item name="title" label="Tên task" rules={[{ required: true, message: 'Nhập tên task' }]}>
						<Input />
					</Form.Item>
					<Form.Item name="description" label="Mô tả">
						<Input.TextArea rows={4} />
					</Form.Item>
					<Form.Item name="deadline" label="Deadline" rules={[{ required: true, message: 'Chọn deadline' }]}>
						<DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
					</Form.Item>
					<Form.Item name="priority" label="Mức độ ưu tiên" rules={[{ required: true, message: 'Chọn mức độ ưu tiên' }]}>
						<Select options={PRIORITY.map((i) => ({ value: i, label: i }))} />
					</Form.Item>
				</Form>
			</Modal>
		</>
	);
};

export default TheoDoiCongViec;
