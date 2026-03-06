import {
	Button,
	Card,
	Col,
	DatePicker,
	Form,
	Input,
	InputNumber,
	Modal,
	Popconfirm,
	Row,
	Select,
	Space,
	Statistic,
	Table,
	Tabs,
	Tag,
	message,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import moment from 'moment';
import type { Moment } from 'moment';
import { useMemo, useState } from 'react';

const { TabPane } = Tabs;

type SubjectCategory = {
	id: number;
	name: string;
};

type StudySession = {
	id: number;
	subjectId: number;
	studyAt: string;
	durationMinutes: number;
	content: string;
	notes?: string;
};

type GoalType = 'subject' | 'total';

type MonthlyGoal = {
	id: number;
	month: string;
	type: GoalType;
	subjectId?: number;
	targetMinutes: number;
};

type CategoryFormValues = {
	name: string;
};

type SessionFormValues = {
	subjectId: number;
	studyAt: Moment;
	durationMinutes: number;
	content: string;
	notes?: string;
};

type GoalFormValues = {
	month: Moment;
	type: GoalType;
	subjectId?: number;
	targetMinutes: number;
};

type StudyData = {
	categories: SubjectCategory[];
	sessions: StudySession[];
	goals: MonthlyGoal[];
};

const STORAGE_KEY = 'study_tracker_data_v1';

const defaultCategories: SubjectCategory[] = [
	{ id: 1, name: 'Toán' },
	{ id: 2, name: 'Văn' },
	{ id: 3, name: 'Anh' },
	{ id: 4, name: 'Khoa học' },
	{ id: 5, name: 'Công nghệ' },
];

const readStorage = (): StudyData => {
	if (typeof window === 'undefined') {
		return { categories: defaultCategories, sessions: [], goals: [] };
	}

	try {
		const raw = window.localStorage.getItem(STORAGE_KEY);
		if (!raw) {
			return { categories: defaultCategories, sessions: [], goals: [] };
		}

		const parsed = JSON.parse(raw) as Partial<StudyData>;
		return {
			categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : defaultCategories,
			sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
			goals: Array.isArray(parsed.goals) ? parsed.goals : [],
		};
	} catch (error) {
		message.warning('Không đọc được dữ liệu localStorage. Đã khởi tạo dữ liệu mặc định.');
		return { categories: defaultCategories, sessions: [], goals: [] };
	}
};

const StudyTracker = () => {
	const initialData = useMemo(() => readStorage(), []);
	const [categories, setCategories] = useState<SubjectCategory[]>(initialData.categories);
	const [sessions, setSessions] = useState<StudySession[]>(initialData.sessions);
	const [goals, setGoals] = useState<MonthlyGoal[]>(initialData.goals);

	const [activeTab, setActiveTab] = useState('categories');

	const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
	const [editingCategory, setEditingCategory] = useState<SubjectCategory | null>(null);

	const [isSessionModalVisible, setIsSessionModalVisible] = useState(false);
	const [editingSession, setEditingSession] = useState<StudySession | null>(null);

	const [isGoalModalVisible, setIsGoalModalVisible] = useState(false);
	const [editingGoal, setEditingGoal] = useState<MonthlyGoal | null>(null);

	const [categoryForm] = Form.useForm<CategoryFormValues>();
	const [sessionForm] = Form.useForm<SessionFormValues>();
	const [goalForm] = Form.useForm<GoalFormValues>();
	const goalType = Form.useWatch('type', goalForm);

	const persistData = (nextCategories: SubjectCategory[], nextSessions: StudySession[], nextGoals: MonthlyGoal[]) => {
		if (typeof window === 'undefined') {
			return;
		}

		window.localStorage.setItem(
			STORAGE_KEY,
			JSON.stringify({
				categories: nextCategories,
				sessions: nextSessions,
				goals: nextGoals,
			}),
		);
	};

	const categoryMap = useMemo(() => {
		const map = new Map<number, SubjectCategory>();
		categories.forEach((item) => map.set(item.id, item));
		return map;
	}, [categories]);

	const nextCategoryId = useMemo(() => {
		if (!categories.length) {
			return 1;
		}
		return Math.max(...categories.map((item) => item.id)) + 1;
	}, [categories]);

	const nextSessionId = useMemo(() => {
		if (!sessions.length) {
			return 1;
		}
		return Math.max(...sessions.map((item) => item.id)) + 1;
	}, [sessions]);

	const nextGoalId = useMemo(() => {
		if (!goals.length) {
			return 1;
		}
		return Math.max(...goals.map((item) => item.id)) + 1;
	}, [goals]);

	const totalDurationMinutes = useMemo(() => {
		return sessions.reduce((sum, item) => sum + item.durationMinutes, 0);
	}, [sessions]);

	const currentMonthMinutes = useMemo(() => {
		const currentMonth = moment().format('YYYY-MM');
		return sessions
			.filter((item) => moment(item.studyAt).format('YYYY-MM') === currentMonth)
			.reduce((sum, item) => sum + item.durationMinutes, 0);
	}, [sessions]);

	const achievedGoalCount = useMemo(() => {
		return goals.filter((goal) => {
			const actual = sessions
				.filter((session) => {
					const sameMonth = moment(session.studyAt).format('YYYY-MM') === goal.month;
					if (!sameMonth) {
						return false;
					}

					if (goal.type === 'total') {
						return true;
					}

					return session.subjectId === goal.subjectId;
				})
				.reduce((sum, session) => sum + session.durationMinutes, 0);

			return actual >= goal.targetMinutes;
		}).length;
	}, [goals, sessions]);

	const openCreateCategory = () => {
		setEditingCategory(null);
		categoryForm.resetFields();
		setIsCategoryModalVisible(true);
	};

	const openEditCategory = (category: SubjectCategory) => {
		setEditingCategory(category);
		categoryForm.setFieldsValue({ name: category.name });
		setIsCategoryModalVisible(true);
	};

	const closeCategoryModal = () => {
		setEditingCategory(null);
		setIsCategoryModalVisible(false);
		categoryForm.resetFields();
	};

	const submitCategory = async () => {
		const values = await categoryForm.validateFields();
		const normalizedName = values.name.trim();
		const duplicated = categories.some(
			(item) => item.name.toLowerCase() === normalizedName.toLowerCase() && item.id !== editingCategory?.id,
		);
		if (duplicated) {
			message.warning('Môn học đã tồn tại');
			return;
		}

		let nextCategories = categories;
		if (editingCategory) {
			nextCategories = categories.map((item) =>
				item.id === editingCategory.id
					? {
						...item,
						name: normalizedName,
					}
					: item,
			);
			message.success('Cập nhật môn học thành công');
		} else {
			nextCategories = [...categories, { id: nextCategoryId, name: normalizedName }];
			message.success('Thêm môn học thành công');
		}

		setCategories(nextCategories);
		persistData(nextCategories, sessions, goals);
		closeCategoryModal();
	};

	const deleteCategory = (categoryId: number) => {
		const nextCategories = categories.filter((item) => item.id !== categoryId);
		const nextSessions = sessions.filter((item) => item.subjectId !== categoryId);
		const nextGoals = goals.filter((item) => !(item.type === 'subject' && item.subjectId === categoryId));

		setCategories(nextCategories);
		setSessions(nextSessions);
		setGoals(nextGoals);
		persistData(nextCategories, nextSessions, nextGoals);
		message.success('Đã xóa môn học và dữ liệu liên quan');
	};

	const openCreateSession = () => {
		setEditingSession(null);
		sessionForm.resetFields();
		sessionForm.setFieldsValue({ studyAt: moment(), durationMinutes: 60 });
		setIsSessionModalVisible(true);
	};

	const openEditSession = (session: StudySession) => {
		setEditingSession(session);
		sessionForm.setFieldsValue({
			subjectId: session.subjectId,
			studyAt: moment(session.studyAt),
			durationMinutes: session.durationMinutes,
			content: session.content,
			notes: session.notes,
		});
		setIsSessionModalVisible(true);
	};

	const closeSessionModal = () => {
		setEditingSession(null);
		setIsSessionModalVisible(false);
		sessionForm.resetFields();
	};

	const submitSession = async () => {
		const values = await sessionForm.validateFields();
		const payload: StudySession = {
			id: editingSession ? editingSession.id : nextSessionId,
			subjectId: values.subjectId,
			studyAt: values.studyAt.toISOString(),
			durationMinutes: Number(values.durationMinutes),
			content: values.content.trim(),
			notes: values.notes?.trim(),
		};

		let nextSessions = sessions;
		if (editingSession) {
			nextSessions = sessions.map((item) => (item.id === editingSession.id ? payload : item));
			message.success('Cập nhật lịch học thành công');
		} else {
			nextSessions = [payload, ...sessions];
			message.success('Thêm lịch học thành công');
		}

		setSessions(nextSessions);
		persistData(categories, nextSessions, goals);
		closeSessionModal();
	};

	const deleteSession = (sessionId: number) => {
		const nextSessions = sessions.filter((item) => item.id !== sessionId);
		setSessions(nextSessions);
		persistData(categories, nextSessions, goals);
		message.success('Đã xóa lịch học');
	};

	const openCreateGoal = () => {
		setEditingGoal(null);
		goalForm.resetFields();
		goalForm.setFieldsValue({ month: moment(), type: 'total', targetMinutes: 600 });
		setIsGoalModalVisible(true);
	};

	const openEditGoal = (goal: MonthlyGoal) => {
		setEditingGoal(goal);
		goalForm.setFieldsValue({
			month: moment(goal.month, 'YYYY-MM'),
			type: goal.type,
			subjectId: goal.subjectId,
			targetMinutes: goal.targetMinutes,
		});
		setIsGoalModalVisible(true);
	};

	const closeGoalModal = () => {
		setEditingGoal(null);
		setIsGoalModalVisible(false);
		goalForm.resetFields();
	};

	const submitGoal = async () => {
		const values = await goalForm.validateFields();
		const payload: MonthlyGoal = {
			id: editingGoal ? editingGoal.id : nextGoalId,
			month: values.month.format('YYYY-MM'),
			type: values.type,
			subjectId: values.type === 'subject' ? values.subjectId : undefined,
			targetMinutes: Number(values.targetMinutes),
		};

		const duplicated = goals.some((goal) => {
			if (goal.id === payload.id) {
				return false;
			}
			if (goal.month !== payload.month || goal.type !== payload.type) {
				return false;
			}
			if (goal.type === 'total') {
				return true;
			}
			return goal.subjectId === payload.subjectId;
		});

		if (duplicated) {
			message.warning('Mục tiêu đã tồn tại cho cấu hình này');
			return;
		}

		let nextGoals = goals;
		if (editingGoal) {
			nextGoals = goals.map((item) => (item.id === editingGoal.id ? payload : item));
			message.success('Cập nhật mục tiêu thành công');
		} else {
			nextGoals = [payload, ...goals];
			message.success('Thêm mục tiêu thành công');
		}

		setGoals(nextGoals);
		persistData(categories, sessions, nextGoals);
		closeGoalModal();
	};

	const deleteGoal = (goalId: number) => {
		const nextGoals = goals.filter((item) => item.id !== goalId);
		setGoals(nextGoals);
		persistData(categories, sessions, nextGoals);
		message.success('Đã xóa mục tiêu');
	};

	const categoryColumns: ColumnsType<SubjectCategory> = [
		{
			title: 'STT',
			width: 80,
			render: (_, __, index) => index + 1,
		},
		{
			title: 'Tên môn học',
			dataIndex: 'name',
			key: 'name',
		},
		{
			title: 'Thao tác',
			key: 'action',
			render: (_, record) => (
				<Space>
					<Button type='link' onClick={() => openEditCategory(record)}>
						Sửa
					</Button>
					<Popconfirm title='Xóa môn học này?' onConfirm={() => deleteCategory(record.id)}>
						<Button type='link' danger>
							Xóa
						</Button>
					</Popconfirm>
				</Space>
			),
		},
	];

	const sessionColumns: ColumnsType<StudySession> = [
		{
			title: 'STT',
			width: 80,
			render: (_, __, index) => index + 1,
		},
		{
			title: 'Môn học',
			dataIndex: 'subjectId',
			key: 'subjectId',
			render: (subjectId: number) => categoryMap.get(subjectId)?.name || 'Không xác định',
		},
		{
			title: 'Ngày giờ học',
			dataIndex: 'studyAt',
			key: 'studyAt',
			render: (studyAt: string) => moment(studyAt).format('DD/MM/YYYY HH:mm'),
		},
		{
			title: 'Thời lượng (phút)',
			dataIndex: 'durationMinutes',
			key: 'durationMinutes',
		},
		{
			title: 'Nội dung đã học',
			dataIndex: 'content',
			key: 'content',
		},
		{
			title: 'Ghi chú',
			dataIndex: 'notes',
			key: 'notes',
			render: (notes?: string) => notes || '-',
		},
		{
			title: 'Thao tác',
			key: 'action',
			render: (_, record) => (
				<Space>
					<Button type='link' onClick={() => openEditSession(record)}>
						Sửa
					</Button>
					<Popconfirm title='Xóa lịch học này?' onConfirm={() => deleteSession(record.id)}>
						<Button type='link' danger>
							Xóa
						</Button>
					</Popconfirm>
				</Space>
			),
		},
	];

	const goalColumns: ColumnsType<MonthlyGoal> = [
		{
			title: 'STT',
			width: 80,
			render: (_, __, index) => index + 1,
		},
		{
			title: 'Tháng',
			dataIndex: 'month',
			key: 'month',
			render: (month: string) => moment(month, 'YYYY-MM').format('MM/YYYY'),
		},
		{
			title: 'Loại mục tiêu',
			dataIndex: 'type',
			key: 'type',
			render: (type: GoalType) => (type === 'total' ? 'Tổng thời lượng' : 'Theo môn học'),
		},
		{
			title: 'Môn học',
			dataIndex: 'subjectId',
			key: 'subjectId',
			render: (subjectId: number | undefined, record) => {
				if (record.type === 'total') {
					return 'Tất cả môn';
				}
				return categoryMap.get(subjectId || 0)?.name || 'Không xác định';
			},
		},
		{
			title: 'Mục tiêu (phút)',
			dataIndex: 'targetMinutes',
			key: 'targetMinutes',
		},
		{
			title: 'Thực tế (phút)',
			key: 'actualMinutes',
			render: (_, goal) => {
				return sessions
					.filter((session) => {
						const sameMonth = moment(session.studyAt).format('YYYY-MM') === goal.month;
						if (!sameMonth) {
							return false;
						}
						if (goal.type === 'total') {
							return true;
						}
						return session.subjectId === goal.subjectId;
					})
					.reduce((sum, session) => sum + session.durationMinutes, 0);
			},
		},
		{
			title: 'Trạng thái',
			key: 'status',
			render: (_, goal) => {
				const actual = sessions
					.filter((session) => {
						const sameMonth = moment(session.studyAt).format('YYYY-MM') === goal.month;
						if (!sameMonth) {
							return false;
						}
						if (goal.type === 'total') {
							return true;
						}
						return session.subjectId === goal.subjectId;
					})
					.reduce((sum, session) => sum + session.durationMinutes, 0);

				return actual >= goal.targetMinutes ? <Tag color='green'>Đã đạt</Tag> : <Tag color='red'>Chưa đạt</Tag>;
			},
		},
		{
			title: 'Thao tác',
			key: 'action',
			render: (_, record) => (
				<Space>
					<Button type='link' onClick={() => openEditGoal(record)}>
						Sửa
					</Button>
					<Popconfirm title='Xóa mục tiêu này?' onConfirm={() => deleteGoal(record.id)}>
						<Button type='link' danger>
							Xóa
						</Button>
					</Popconfirm>
				</Space>
			),
		},
	];

	return (
		<Space direction='vertical' size={16} style={{ width: '100%' }}>
			<Row gutter={[16, 16]}>
				<Col xs={24} sm={12} lg={8}>
					<Card>
						<Statistic title='Tổng môn học' value={categories.length} />
					</Card>
				</Col>
				<Col xs={24} sm={12} lg={8}>
					<Card>
						<Statistic title='Tổng thời lượng học (phút)' value={totalDurationMinutes} />
					</Card>
				</Col>
				<Col xs={24} sm={12} lg={8}>
					<Card>
						<Statistic title='Mục tiêu đạt được' value={`${achievedGoalCount}/${goals.length}`} />
					</Card>
				</Col>
				<Col span={24}>
					<Card>
						<Statistic title='Tổng thời lượng học tháng hiện tại (phút)' value={currentMonthMinutes} />
					</Card>
				</Col>
			</Row>

			<Card title='Bài 2 - Quản lý tiến độ học tập'>
				<Tabs activeKey={activeTab} onChange={setActiveTab}>
					<TabPane tab='Danh mục môn học' key='categories'>
						<Space direction='vertical' size={16} style={{ width: '100%' }}>
							<Button type='primary' onClick={openCreateCategory}>
								Thêm môn học
							</Button>
							<Table<SubjectCategory>
								rowKey='id'
								columns={categoryColumns}
								dataSource={categories}
								pagination={false}
							/>
						</Space>
					</TabPane>

					<TabPane tab='Tiến độ học tập' key='sessions'>
						<Space direction='vertical' size={16} style={{ width: '100%' }}>
							<Button type='primary' onClick={openCreateSession} disabled={!categories.length}>
								Thêm lịch học
							</Button>
							<Table<StudySession>
								rowKey='id'
								columns={sessionColumns}
								dataSource={sessions}
								pagination={{ pageSize: 5, showSizeChanger: false }}
							/>
						</Space>
					</TabPane>

					<TabPane tab='Mục tiêu học tập tháng' key='goals'>
						<Space direction='vertical' size={16} style={{ width: '100%' }}>
							<Button type='primary' onClick={openCreateGoal}>
								Thêm mục tiêu
							</Button>
							<Table<MonthlyGoal>
								rowKey='id'
								columns={goalColumns}
								dataSource={goals}
								pagination={{ pageSize: 5, showSizeChanger: false }}
							/>
						</Space>
					</TabPane>
				</Tabs>
			</Card>

			<Modal
				title={editingCategory ? 'Sửa mon hoc' : 'Thêm môn học'}
				visible={isCategoryModalVisible}
				onCancel={closeCategoryModal}
				onOk={submitCategory}
				okText='Lưu'
				cancelText='Hủy'
			>
				<Form<CategoryFormValues> form={categoryForm} layout='vertical'>
					<Form.Item
						name='name'
						label='Tên môn học'
						rules={[
							{ required: true, message: 'Vui lòng nhập tên môn học' },
							{ whitespace: true, message: 'Tên môn học không được để trống' },
						]}
					>
						<Input placeholder='Ví dụ: Lịch sử, Địa lý...' />
					</Form.Item>
				</Form>
			</Modal>

			<Modal
				title={editingSession ? 'Sửa lịch học' : 'Thêm lịch học'}
				visible={isSessionModalVisible}
				onCancel={closeSessionModal}
				onOk={submitSession}
				okText='Lưu'
				cancelText='Hủy'
				width={640}
			>
				<Form<SessionFormValues> form={sessionForm} layout='vertical'>
					<Form.Item
						name='subjectId'
						label='Môn học'
						rules={[{ required: true, message: 'Vui lòng chọn môn học' }]}
					>
						<Select placeholder='Chọn môn học'>
							{categories.map((item) => (
								<Select.Option key={item.id} value={item.id}>
									{item.name}
								</Select.Option>
							))}
						</Select>
					</Form.Item>

					<Form.Item
						name='studyAt'
						label='Ngày giờ học'
						rules={[{ required: true, message: 'Vui lòng chọn ngày giờ học' }]}
					>
						<DatePicker showTime style={{ width: '100%' }} format='DD/MM/YYYY HH:mm' />
					</Form.Item>

					<Form.Item
						name='durationMinutes'
						label='Thời lượng học (phút)'
						rules={[
							{ required: true, message: 'Vui lòng nhập thời lượng học' },
							{
								validator: (_, value) => {
									const parsed = Number(value);
									if (!Number.isInteger(parsed) || parsed <= 0) {
										return Promise.reject(new Error('Thời lượng phải là số nguyên dương'));
									}
									return Promise.resolve();
								},
							},
						]}
					>
						<InputNumber min={1} precision={0} style={{ width: '100%' }} />
					</Form.Item>

					<Form.Item
						name='content'
						label='Nội dung đã học'
						rules={[
							{ required: true, message: 'Vui lòng nhập nội dung đã học' },
							{ whitespace: true, message: 'Nội dung không được để trống' },
						]}
					>
						<Input.TextArea rows={3} placeholder='Tóm tắt kiến thức đã học' />
					</Form.Item>

					<Form.Item name='notes' label='Ghi chú'>
						<Input.TextArea rows={2} placeholder='Thông tin bổ sung (nếu có)' />
					</Form.Item>
				</Form>
			</Modal>

			<Modal
				title={editingGoal ? 'Sửa mục tiêu tháng' : 'Thêm mục tiêu tháng'}
				visible={isGoalModalVisible}
				onCancel={closeGoalModal}
				onOk={submitGoal}
				okText='Lưu'
				cancelText='Hủy'
			>
				<Form<GoalFormValues> form={goalForm} layout='vertical'>
					<Form.Item
						name='month'
						label='Tháng'
						rules={[{ required: true, message: 'Vui lòng chọn tháng' }]}
					>
						<DatePicker picker='month' style={{ width: '100%' }} format='MM/YYYY' />
					</Form.Item>

					<Form.Item
						name='type'
						label='Loại mục tiêu'
						rules={[{ required: true, message: 'Vui lòng chọn loại mục tiêu' }]}
					>
						<Select>
							<Select.Option value='total'>Tổng thời lượng hoc trong thang</Select.Option>
							<Select.Option value='subject'>Mục tiêu theo môn học</Select.Option>
						</Select>
					</Form.Item>

					{goalType === 'subject' && (
						<Form.Item
							name='subjectId'
							label='Môn học'
							rules={[{ required: true, message: 'Vui lòng chọn môn học' }]}
						>
							<Select placeholder='Chọn môn học'>
								{categories.map((item) => (
									<Select.Option key={item.id} value={item.id}>
										{item.name}
									</Select.Option>
								))}
							</Select>
						</Form.Item>
					)}

					<Form.Item
						name='targetMinutes'
						label='Mục tiêu thời lượng (phút)'
						rules={[
							{ required: true, message: 'Vui lòng nhập mục tiêu thời lượng' },
							{
								validator: (_, value) => {
									const parsed = Number(value);
									if (!Number.isInteger(parsed) || parsed <= 0) {
										return Promise.reject(new Error('Mục tiêu phải là số nguyên dương'));
									}
									return Promise.resolve();
								},
							},
						]}
					>
						<InputNumber min={1} precision={0} style={{ width: '100%' }} />
					</Form.Item>
				</Form>
			</Modal>
		</Space>
	);
};

export default StudyTracker;
