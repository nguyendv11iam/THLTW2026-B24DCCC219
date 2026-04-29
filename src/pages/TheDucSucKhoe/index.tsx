import {
	Button,
	Card,
	DatePicker,
	Drawer,
	Input,
	InputNumber,
	List,
	Modal,
	Popconfirm,
	Progress,
	Row,
	Col,
	Segmented,
	Select,
	Space,
	Statistic,
	Table,
	Tabs,
	Tag,
	Timeline,
	message,
} from 'antd';
import moment from 'moment';
import { useEffect, useMemo, useState } from 'react';

const { RangePicker } = DatePicker;
const TYPES = ['Cardio', 'Strength', 'Yoga', 'HIIT', 'Other'];
const GOAL_TYPES = ['Giảm cân', 'Tăng cơ', 'Cải thiện sức bền', 'Khác'];
const STATUS = ['Đang thực hiện', 'Đã đạt', 'Đã hủy'];

type Workout = { id: number; date: string; name: string; type: string; minutes: number; calories: number; note: string; status: string };
type Health = { id: number; date: string; weight: number; height: number; heart: number; note: string };
type Goal = { id: number; name: string; type: string; target: number; current: number; deadline: string; status: string };
type Exercise = { id: number; name: string; group: string; level: string; desc: string; calories: number; guide: string };

const workouts0: Workout[] = [
	{ id: 1, date: '2026-04-29', name: 'Chạy bộ buổi sáng', type: 'Cardio', minutes: 35, calories: 300, note: 'Chạy quanh công viên', status: 'Hoàn thành' },
	{ id: 2, date: '2026-04-28', name: 'Tập ngực', type: 'Strength', minutes: 50, calories: 420, note: 'Bench press, chống đẩy', status: 'Hoàn thành' },
	{ id: 3, date: '2026-04-27', name: 'Yoga giãn cơ', type: 'Yoga', minutes: 30, calories: 120, note: 'Thư giãn cuối ngày', status: 'Hoàn thành' },
	{ id: 4, date: '2026-04-23', name: 'HIIT tại nhà', type: 'HIIT', minutes: 25, calories: 280, note: 'Burpee, squat jump', status: 'Hoàn thành' },
	{ id: 5, date: '2026-04-18', name: 'Đi bộ nhanh', type: 'Cardio', minutes: 40, calories: 210, note: 'Nhẹ nhàng', status: 'Bỏ lỡ' },
	{ id: 6, date: '2026-04-10', name: 'Tập lưng', type: 'Strength', minutes: 45, calories: 360, note: 'Deadlift nhẹ', status: 'Hoàn thành' },
];

const health0: Health[] = [
	{ id: 1, date: '2026-04-01', weight: 68, height: 172, heart: 72, note: 'Đầu tháng' },
	{ id: 2, date: '2026-04-08', weight: 67.5, height: 172, heart: 70, note: 'Ăn uống tốt hơn' },
	{ id: 3, date: '2026-04-15', weight: 67, height: 172, heart: 69, note: 'Ngủ đủ hơn' },
	{ id: 4, date: '2026-04-22', weight: 66.6, height: 172, heart: 68, note: 'Tiến bộ nhẹ' },
];

const goals0: Goal[] = [
	{ id: 1, name: 'Đốt 4000 calo trong tháng', type: 'Cải thiện sức bền', target: 4000, current: 1690, deadline: '2026-04-30', status: 'Đang thực hiện' },
	{ id: 2, name: 'Giảm còn 66kg', type: 'Giảm cân', target: 66, current: 66.6, deadline: '2026-05-15', status: 'Đang thực hiện' },
	{ id: 3, name: 'Tập đủ 15 buổi', type: 'Khác', target: 15, current: 6, deadline: '2026-04-30', status: 'Đang thực hiện' },
];

const exercises0: Exercise[] = [
	{ id: 1, name: 'Chạy bộ', group: 'Legs', level: 'Dễ', desc: 'Tốt cho tim mạch', calories: 500, guide: 'Khởi động 5 phút, chạy tốc độ vừa 20-30 phút, đi bộ thả lỏng cuối buổi.' },
	{ id: 2, name: 'Push up', group: 'Chest', level: 'Trung bình', desc: 'Tập ngực và tay sau', calories: 300, guide: 'Giữ thân người thẳng, hạ ngực gần sàn rồi đẩy lên. Tập 3 hiệp, mỗi hiệp 10-15 lần.' },
	{ id: 3, name: 'Plank', group: 'Core', level: 'Dễ', desc: 'Tăng sức bền cơ bụng', calories: 180, guide: 'Chống khuỷu tay, giữ lưng thẳng. Mỗi hiệp giữ 30-60 giây.' },
	{ id: 4, name: 'Squat', group: 'Legs', level: 'Trung bình', desc: 'Tập đùi và mông', calories: 350, guide: 'Hai chân rộng bằng vai, hạ hông xuống và đứng lên. Không để gối đổ vào trong.' },
	{ id: 5, name: 'Shoulder Press', group: 'Shoulders', level: 'Khó', desc: 'Tập vai', calories: 320, guide: 'Đẩy tạ từ ngang vai lên cao, kiểm soát khi hạ xuống. Chọn tạ vừa sức.' },
	{ id: 6, name: 'Yoga Flow', group: 'Full Body', level: 'Dễ', desc: 'Giãn cơ toàn thân', calories: 160, guide: 'Thực hiện chuỗi động tác chậm, hít thở đều, giữ mỗi tư thế 20-30 giây.' },
];

const bmi = (w: number, h: number) => +(w / (h / 100) ** 2).toFixed(1);
const bmiTag = (value: number) => {
	if (value < 18.5) return <Tag color="blue">Thiếu cân</Tag>;
	if (value < 25) return <Tag color="green">Bình thường</Tag>;
	if (value < 30) return <Tag color="gold">Thừa cân</Tag>;
	return <Tag color="red">Béo phì</Tag>;
};
const percent = (a: number, b: number) => Math.min(100, Math.round((a / b) * 100));
const loadData = <T,>(key: string, fallback: T): T => {
	if (typeof window === 'undefined') return fallback;
	try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch { return fallback; }
};
const saveData = (key: string, data: unknown) => {
	if (typeof window !== 'undefined') localStorage.setItem(key, JSON.stringify(data));
};
const newWorkoutDraft = () => ({ date: moment(), name: '', type: 'Cardio', minutes: 30, calories: 200, weight: undefined as number | undefined, note: '', status: 'Hoàn thành' });
const newHealthDraft = () => ({ date: moment(), weight: undefined as number | undefined, height: 170, heart: 70, note: '' });
const newGoalDraft = () => ({ name: '', type: GOAL_TYPES[0], target: 1, current: 0, deadline: moment() });
const newExerciseDraft = () => ({ name: '', group: 'Chest', level: 'Dễ', desc: '', calories: 100, guide: '' });

const TheDucSucKhoe = () => {
	const [workouts, setWorkouts] = useState<Workout[]>(() => loadData('fitness-workouts', workouts0));
	const [healths, setHealths] = useState<Health[]>(() => loadData('fitness-healths', health0));
	const [goals, setGoals] = useState<Goal[]>(() => loadData('fitness-goals', goals0));
	const [exercises, setExercises] = useState<Exercise[]>(() => loadData('fitness-exercises', exercises0));
	const [workoutPage, setWorkoutPage] = useState(false);
	const [workoutDraft, setWorkoutDraft] = useState<any>(newWorkoutDraft());
	const [healthPage, setHealthPage] = useState(false);
	const [healthDraft, setHealthDraft] = useState<any>(newHealthDraft());
	const [goalOpen, setGoalOpen] = useState(false);
	const [goalDraft, setGoalDraft] = useState<any>(newGoalDraft());
	const [exercisePage, setExercisePage] = useState(false);
	const [exerciseDraft, setExerciseDraft] = useState<any>(newExerciseDraft());
	const [workoutEdit, setWorkoutEdit] = useState<Workout | null>(null);
	const [healthEdit, setHealthEdit] = useState<Health | null>(null);
	const [exerciseEdit, setExerciseEdit] = useState<Exercise | null>(null);
	const [exerciseView, setExerciseView] = useState<Exercise | null>(null);
	const [q, setQ] = useState('');
	const [typeFilter, setTypeFilter] = useState('');
	const [range, setRange] = useState<any>(null);
	const [goalStatus, setGoalStatus] = useState('Tất cả');
	const [exerciseQ, setExerciseQ] = useState('');
	const [muscle, setMuscle] = useState('');
	const [level, setLevel] = useState('');

	useEffect(() => saveData('fitness-workouts', workouts), [workouts]);
	useEffect(() => saveData('fitness-healths', healths), [healths]);
	useEffect(() => saveData('fitness-goals', goals), [goals]);
	useEffect(() => saveData('fitness-exercises', exercises), [exercises]);

	const monthWorkouts = workouts.filter((i) => moment(i.date).isSame(moment(), 'month') && i.status === 'Hoàn thành');
	const totalCal = monthWorkouts.reduce((s, i) => s + i.calories, 0);
	const goalDone = goals.length ? Math.round(goals.reduce((s, i) => s + percent(i.current, i.target), 0) / goals.length) : 0;
	const streak = useMemo(() => {
		const days = new Set(workouts.filter((i) => i.status === 'Hoàn thành').map((i) => i.date));
		let count = 0;
		for (let d = moment(); days.has(d.format('YYYY-MM-DD')); d = d.subtract(1, 'day')) count += 1;
		return count;
	}, [workouts]);
	const weekData = [1, 2, 3, 4, 5].map((w) => monthWorkouts.filter((i) => Math.ceil(moment(i.date).date() / 7) === w).length);
	const recent = [...workouts].sort((a, b) => +moment(b.date) - +moment(a.date)).slice(0, 5);
	const healthLine = [...healths].sort((a, b) => +moment(a.date) - +moment(b.date));
	const latestHealth = [...healths].sort((a, b) => +moment(b.date) - +moment(a.date))[0];
	const weights = healthLine.map((i) => i.weight);
	const minWeight = weights.length ? Math.min(...weights) : 0;
	const maxWeight = weights.length ? Math.max(...weights) : 0;
	const weightRange = maxWeight - minWeight || 1;
	const linePoints = healthLine.map((i, index) => {
		const x = 40 + (index * 300) / Math.max(healthLine.length - 1, 1);
		const y = 130 - ((i.weight - minWeight) / weightRange) * 90;
		return { ...i, x, y };
	});

	const filteredWorkouts = workouts.filter((i) => {
		const okQ = !q || i.name.toLowerCase().includes(q.toLowerCase());
		const okType = !typeFilter || i.type === typeFilter;
		const okDate = !range || moment(i.date).isBetween(range[0], range[1], 'day', '[]');
		return okQ && okType && okDate;
	});

	const openWorkout = (item?: Workout) => {
		setWorkoutEdit(item || null);
		setWorkoutDraft(item ? { ...item, weight: healths.find((h) => h.date === item.date)?.weight, date: moment(item.date) } : newWorkoutDraft());
		setWorkoutPage(true);
	};
	const closeWorkout = () => {
		setWorkoutPage(false);
		setWorkoutEdit(null);
		setWorkoutDraft(newWorkoutDraft());
	};
	const setWorkoutValue = (key: string, value: any) => setWorkoutDraft((old: any) => ({ ...old, [key]: value }));
	const saveWorkout = () => {
		if (!workoutDraft.date || !workoutDraft.name?.trim() || !workoutDraft.type || !workoutDraft.minutes || !workoutDraft.calories) {
			message.warning('Vui lòng nhập đủ thông tin buổi tập');
			return;
		}
		const item: Workout = {
			id: workoutEdit?.id || Date.now(),
			date: workoutDraft.date.format('YYYY-MM-DD'),
			name: workoutDraft.name.trim(),
			type: workoutDraft.type,
			minutes: Number(workoutDraft.minutes),
			calories: Number(workoutDraft.calories),
			note: workoutDraft.note || '',
			status: workoutDraft.status || 'Hoàn thành',
		};
		setWorkouts(workoutEdit ? workouts.map((i) => (i.id === workoutEdit.id ? item : i)) : [item, ...workouts]);
		if (workoutDraft.weight) {
			const sameDay = healths.find((i) => i.date === item.date);
			const nextHealth: Health = {
				id: sameDay?.id || Date.now() + 1,
				date: item.date,
				weight: Number(workoutDraft.weight),
				height: sameDay?.height || latestHealth?.height || 170,
				heart: sameDay?.heart || latestHealth?.heart || 70,
				note: sameDay?.note || 'Cập nhật từ nhật ký tập luyện',
			};
			setHealths(sameDay ? healths.map((i) => (i.id === sameDay.id ? nextHealth : i)) : [nextHealth, ...healths]);
		}
		closeWorkout();
		message.success(workoutDraft.weight ? 'Đã lưu buổi tập và cập nhật cân nặng' : 'Đã lưu buổi tập');
	};

	const openHealth = (item?: Health) => {
		setHealthEdit(item || null);
		setHealthDraft(item ? { ...item, date: moment(item.date) } : { ...newHealthDraft(), height: latestHealth?.height || 170, heart: latestHealth?.heart || 70 });
		setHealthPage(true);
	};
	const closeHealth = () => {
		setHealthPage(false);
		setHealthEdit(null);
		setHealthDraft({ ...newHealthDraft(), height: latestHealth?.height || 170, heart: latestHealth?.heart || 70 });
	};
	const saveHealth = () => {
		if (!healthDraft.date || !healthDraft.weight || !healthDraft.height || !healthDraft.heart) {
			message.warning('Vui lòng nhập đủ chỉ số sức khỏe');
			return;
		}
		const item = { ...healthDraft, date: healthDraft.date.format('YYYY-MM-DD'), id: healthEdit?.id || Date.now() };
		setHealths(healthEdit ? healths.map((i) => (i.id === healthEdit.id ? item : i)) : [item, ...healths]);
		closeHealth();
		message.success('Đã lưu chỉ số sức khỏe');
	};

	const openGoal = () => {
		setGoalDraft(newGoalDraft());
		setGoalOpen(true);
	};
	const closeGoal = () => {
		setGoalOpen(false);
		setGoalDraft(newGoalDraft());
	};
	const saveGoal = () => {
		if (!goalDraft.name?.trim() || !goalDraft.type || !goalDraft.target || !goalDraft.deadline) {
			message.warning('Vui lòng nhập đủ thông tin mục tiêu');
			return;
		}
		setGoals([{ ...goalDraft, name: goalDraft.name.trim(), deadline: goalDraft.deadline.format('YYYY-MM-DD'), status: 'Đang thực hiện', id: Date.now() }, ...goals]);
		closeGoal();
		message.success('Đã thêm mục tiêu');
	};

	const openExercise = (item?: Exercise) => {
		setExerciseEdit(item || null);
		setExerciseDraft(item || newExerciseDraft());
		setExercisePage(true);
	};
	const closeExercise = () => {
		setExercisePage(false);
		setExerciseEdit(null);
		setExerciseDraft(newExerciseDraft());
	};
	const saveExercise = () => {
		if (!exerciseDraft.name?.trim() || !exerciseDraft.group || !exerciseDraft.level || !exerciseDraft.calories) {
			message.warning('Vui lòng nhập đủ thông tin bài tập');
			return;
		}
		const item = { ...exerciseDraft, name: exerciseDraft.name.trim(), id: exerciseEdit?.id || Date.now() };
		setExercises(exerciseEdit ? exercises.map((i) => (i.id === exerciseEdit.id ? item : i)) : [item, ...exercises]);
		closeExercise();
		message.success('Đã lưu bài tập');
	};

	const exerciseRows = exercises.filter((i) => (!exerciseQ || i.name.toLowerCase().includes(exerciseQ.toLowerCase())) && (!muscle || i.group === muscle) && (!level || i.level === level));

	return (
		<Tabs defaultActiveKey="dashboard">
			<Tabs.TabPane tab="Dashboard" key="dashboard">
				<Row gutter={[16, 16]}>
					{[
						['Tổng buổi tập tháng', monthWorkouts.length],
						['Tổng calo đã đốt', totalCal],
						['Streak hiện tại', streak],
						['Hoàn thành mục tiêu', `${goalDone}%`],
					].map(([title, value]) => (
						<Col xs={24} md={6} key={title}>
							<Card><Statistic title={title} value={value as any} /></Card>
						</Col>
					))}
				</Row>
				<Row gutter={[16, 16]} style={{ marginTop: 16 }}>
					<Col xs={24} md={12}>
						<Card title="Số buổi tập theo tuần">
							<Space align="end" style={{ height: 170 }}>
								{weekData.map((n, i) => <div key={i} style={{ textAlign: 'center' }}><div style={{ height: n * 35 + 8, width: 45, background: '#69c0ff' }} /><div>Tuần {i + 1}</div></div>)}
							</Space>
						</Card>
					</Col>
					<Col xs={24} md={12}>
						<Card title="Thay đổi cân nặng" extra={<span style={{ color: '#999' }}>Hiện tại: {latestHealth?.weight || '--'} kg</span>}>
							<svg width="100%" height="170">
								<line x1="30" y1="20" x2="30" y2="135" stroke="#ddd" />
								<line x1="30" y1="135" x2="350" y2="135" stroke="#ddd" />
								<polyline fill="none" stroke="#52c41a" strokeWidth="3" points={linePoints.map((i) => `${i.x},${i.y}`).join(' ')} />
								{linePoints.map((i) => (
									<g key={i.id}>
										<circle cx={i.x} cy={i.y} r="4" fill="#52c41a" />
										<text x={i.x - 12} y={i.y - 8} fontSize="11">{i.weight}kg</text>
										<text x={i.x - 18} y="155" fontSize="10">{moment(i.date).format('DD/MM')}</text>
									</g>
								))}
							</svg>
							<div style={{ color: '#888' }}>Bạn có thể nhập cân nặng ngay khi thêm buổi tập.</div>
						</Card>
					</Col>
					<Col span={24}>
						<Card title="5 hoạt động gần nhất">
							<Timeline>{recent.map((i) => <Timeline.Item key={i.id}>{i.date}: {i.name} - {i.calories} calo</Timeline.Item>)}</Timeline>
						</Card>
					</Col>
				</Row>
			</Tabs.TabPane>

			<Tabs.TabPane tab="Nhật ký tập luyện" key="workout">
				{workoutPage ? (
					<Card
						title={workoutEdit ? 'Sửa buổi tập' : 'Thêm buổi tập'}
						extra={
							<Space>
								<Button onClick={closeWorkout}>Quay lại</Button>
								<Button type="primary" onClick={saveWorkout}>Lưu</Button>
							</Space>
						}
					>
						<Row gutter={[16, 16]}>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Ngày tập</div>
								<DatePicker value={workoutDraft.date} onChange={(v) => setWorkoutValue('date', v)} style={{ width: '100%' }} format="DD/MM/YYYY" />
							</Col>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Loại bài tập</div>
								<Select value={workoutDraft.type} onChange={(v) => setWorkoutValue('type', v)} style={{ width: '100%' }} options={TYPES.map((i) => ({ value: i, label: i }))} />
							</Col>
							<Col span={24}>
								<div style={{ marginBottom: 6 }}>Tên bài tập</div>
								<Input value={workoutDraft.name} onChange={(e) => setWorkoutValue('name', e.target.value)} placeholder="Ví dụ: Chạy bộ, tập ngực, yoga..." />
							</Col>
							<Col xs={24} md={6}>
								<div style={{ marginBottom: 6 }}>Thời lượng</div>
								<InputNumber min={1} value={workoutDraft.minutes} onChange={(v) => setWorkoutValue('minutes', v || 0)} addonAfter="phút" style={{ width: '100%' }} />
							</Col>
							<Col xs={24} md={6}>
								<div style={{ marginBottom: 6 }}>Calo đốt</div>
								<InputNumber min={1} value={workoutDraft.calories} onChange={(v) => setWorkoutValue('calories', v || 0)} addonAfter="calo" style={{ width: '100%' }} />
							</Col>
							<Col xs={24} md={6}>
								<div style={{ marginBottom: 6 }}>Cân nặng hôm nay</div>
								<InputNumber min={1} value={workoutDraft.weight} onChange={(v) => setWorkoutValue('weight', v || undefined)} addonAfter="kg" style={{ width: '100%' }} placeholder="Nếu muốn cập nhật" />
							</Col>
							<Col xs={24} md={6}>
								<div style={{ marginBottom: 6 }}>Trạng thái</div>
								<Select value={workoutDraft.status} onChange={(v) => setWorkoutValue('status', v)} style={{ width: '100%' }} options={['Hoàn thành', 'Bỏ lỡ'].map((i) => ({ value: i, label: i }))} />
							</Col>
							<Col span={24}>
								<div style={{ marginBottom: 6 }}>Ghi chú</div>
								<Input.TextArea value={workoutDraft.note} onChange={(e) => setWorkoutValue('note', e.target.value)} placeholder="Ghi chú thêm nếu có" rows={4} />
							</Col>
						</Row>
					</Card>
				) : (
					<>
						<Space wrap style={{ marginBottom: 16 }}>
							<Input.Search placeholder="Tìm tên bài tập" onChange={(e) => setQ(e.target.value)} style={{ width: 220 }} />
							<Select allowClear placeholder="Loại bài tập" style={{ width: 160 }} onChange={(v) => setTypeFilter(v || '')} options={TYPES.map((i) => ({ value: i, label: i }))} />
							<RangePicker onChange={(v) => setRange(v)} />
							<Button type="primary" onClick={() => openWorkout()}>Thêm buổi tập</Button>
						</Space>
						<Table rowKey="id" dataSource={filteredWorkouts} columns={[
							{ title: 'Ngày', dataIndex: 'date' },
							{ title: 'Loại bài tập', dataIndex: 'type' },
							{ title: 'Tên bài tập', dataIndex: 'name' },
							{ title: 'Thời lượng', dataIndex: 'minutes', render: (v) => `${v} phút` },
							{ title: 'Calo đốt', dataIndex: 'calories' },
							{ title: 'Ghi chú', dataIndex: 'note' },
							{ title: 'Trạng thái', dataIndex: 'status', render: (v) => <Tag color={v === 'Hoàn thành' ? 'green' : 'red'}>{v}</Tag> },
							{ title: 'Thao tác', render: (_, r: Workout) => <Space><a onClick={() => openWorkout(r)}>Sửa</a><Popconfirm title="Xóa buổi tập này?" onConfirm={() => setWorkouts(workouts.filter((i) => i.id !== r.id))}><a>Xóa</a></Popconfirm></Space> },
						]} />
					</>
				)}
			</Tabs.TabPane>

			<Tabs.TabPane tab="Chỉ số sức khỏe" key="health">
				{healthPage ? (
					<Card
						title={healthEdit ? 'Sửa chỉ số sức khỏe' : 'Thêm chỉ số sức khỏe'}
						extra={<Space><Button onClick={closeHealth}>Quay lại</Button><Button type="primary" onClick={saveHealth}>Lưu</Button></Space>}
					>
						<Row gutter={[16, 16]}>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Ngày</div>
								<DatePicker value={healthDraft.date} onChange={(v) => setHealthDraft({ ...healthDraft, date: v })} style={{ width: '100%' }} format="DD/MM/YYYY" />
							</Col>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Cân nặng</div>
								<InputNumber min={1} value={healthDraft.weight} onChange={(v) => setHealthDraft({ ...healthDraft, weight: v || undefined })} addonAfter="kg" style={{ width: '100%' }} />
							</Col>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Chiều cao</div>
								<InputNumber min={1} value={healthDraft.height} onChange={(v) => setHealthDraft({ ...healthDraft, height: v || 0 })} addonAfter="cm" style={{ width: '100%' }} />
							</Col>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Nhịp tim nghỉ</div>
								<InputNumber min={1} value={healthDraft.heart} onChange={(v) => setHealthDraft({ ...healthDraft, heart: v || 0 })} addonAfter="bpm" style={{ width: '100%' }} />
							</Col>
							<Col span={24}>
								<div style={{ marginBottom: 6 }}>Ghi chú</div>
								<Input.TextArea value={healthDraft.note} onChange={(e) => setHealthDraft({ ...healthDraft, note: e.target.value })} rows={4} />
							</Col>
						</Row>
					</Card>
				) : (
					<>
						<Button type="primary" style={{ marginBottom: 16 }} onClick={() => openHealth()}>Thêm chỉ số</Button>
						<Table rowKey="id" dataSource={healths} columns={[
							{ title: 'Ngày', dataIndex: 'date' },
							{ title: 'Cân nặng', dataIndex: 'weight', render: (v) => `${v} kg` },
							{ title: 'Chiều cao', dataIndex: 'height', render: (v) => `${v} cm` },
							{ title: 'BMI', render: (_, r: Health) => <Space>{bmi(r.weight, r.height)} {bmiTag(bmi(r.weight, r.height))}</Space> },
							{ title: 'Nhịp tim nghỉ', dataIndex: 'heart', render: (v) => `${v} bpm` },
							{ title: 'Ghi chú', dataIndex: 'note' },
							{ title: 'Thao tác', render: (_, r: Health) => <Space><a onClick={() => openHealth(r)}>Sửa</a><Popconfirm title="Xóa chỉ số này?" onConfirm={() => setHealths(healths.filter((i) => i.id !== r.id))}><a>Xóa</a></Popconfirm></Space> },
						]} />
					</>
				)}
			</Tabs.TabPane>

			<Tabs.TabPane tab="Mục tiêu" key="goals">
				<Space style={{ marginBottom: 16 }} wrap>
					<Segmented options={['Tất cả', ...STATUS]} value={goalStatus} onChange={(v) => setGoalStatus(String(v))} />
					<Button type="primary" onClick={openGoal}>Thêm mục tiêu</Button>
				</Space>
				<Row gutter={[16, 16]}>
					{goals.filter((i) => goalStatus === 'Tất cả' || i.status === goalStatus).map((g) => (
						<Col xs={24} md={8} key={g.id}>
							<Card title={g.name} extra={<Popconfirm title="Xóa mục tiêu này?" onConfirm={() => setGoals(goals.filter((i) => i.id !== g.id))}><a>Xóa</a></Popconfirm>}>
								<p>Loại: {g.type}</p>
								<p>Mục tiêu: {g.target}</p>
								<p>Hiện tại: {g.current}</p>
								<p>Deadline: {g.deadline}</p>
								<p>Trạng thái: <Tag color={g.status === 'Đã đạt' ? 'green' : g.status === 'Đã hủy' ? 'red' : 'blue'}>{g.status}</Tag></p>
								<Progress percent={percent(g.current, g.target)} />
								<Space wrap>
									<InputNumber value={g.current} min={0} onChange={(v) => setGoals(goals.map((i) => i.id === g.id ? { ...i, current: Number(v), status: Number(v) >= i.target ? 'Đã đạt' : i.status === 'Đã đạt' ? 'Đang thực hiện' : i.status } : i))} />
									<span>/ {g.target}</span>
									<Select value={g.status} style={{ width: 140 }} onChange={(v) => setGoals(goals.map((i) => i.id === g.id ? { ...i, status: v } : i))} options={STATUS.map((i) => ({ value: i, label: i }))} />
								</Space>
							</Card>
						</Col>
					))}
				</Row>
				<Drawer
					visible={goalOpen}
					title="Thêm mục tiêu"
					width={420}
					onClose={closeGoal}
					footer={<Space><Button onClick={closeGoal}>Hủy</Button><Button type="primary" onClick={saveGoal}>Lưu</Button></Space>}
				>
					<div style={{ marginBottom: 16 }}>
						<div style={{ marginBottom: 6 }}>Tên mục tiêu</div>
						<Input value={goalDraft.name} onChange={(e) => setGoalDraft({ ...goalDraft, name: e.target.value })} />
					</div>
					<div style={{ marginBottom: 16 }}>
						<div style={{ marginBottom: 6 }}>Loại mục tiêu</div>
						<Select value={goalDraft.type} onChange={(v) => setGoalDraft({ ...goalDraft, type: v })} style={{ width: '100%' }} options={GOAL_TYPES.map((i) => ({ value: i, label: i }))} />
					</div>
					<div style={{ marginBottom: 16 }}>
						<div style={{ marginBottom: 6 }}>Giá trị mục tiêu</div>
						<InputNumber min={1} value={goalDraft.target} onChange={(v) => setGoalDraft({ ...goalDraft, target: v || 0 })} style={{ width: '100%' }} />
					</div>
					<div style={{ marginBottom: 16 }}>
						<div style={{ marginBottom: 6 }}>Giá trị hiện tại</div>
						<InputNumber min={0} value={goalDraft.current} onChange={(v) => setGoalDraft({ ...goalDraft, current: v || 0 })} style={{ width: '100%' }} />
					</div>
					<div>
						<div style={{ marginBottom: 6 }}>Deadline</div>
						<DatePicker value={goalDraft.deadline} onChange={(v) => setGoalDraft({ ...goalDraft, deadline: v })} style={{ width: '100%' }} format="DD/MM/YYYY" />
					</div>
				</Drawer>
			</Tabs.TabPane>

			<Tabs.TabPane tab="Thư viện bài tập" key="library">
				{exercisePage ? (
					<Card
						title={exerciseEdit ? 'Sửa bài tập' : 'Thêm bài tập'}
						extra={<Space><Button onClick={closeExercise}>Quay lại</Button><Button type="primary" onClick={saveExercise}>Lưu</Button></Space>}
					>
						<Row gutter={[16, 16]}>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Tên bài tập</div>
								<Input value={exerciseDraft.name} onChange={(e) => setExerciseDraft({ ...exerciseDraft, name: e.target.value })} />
							</Col>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Nhóm cơ</div>
								<Select value={exerciseDraft.group} onChange={(v) => setExerciseDraft({ ...exerciseDraft, group: v })} style={{ width: '100%' }} options={['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Full Body'].map((i) => ({ value: i, label: i }))} />
							</Col>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Độ khó</div>
								<Select value={exerciseDraft.level} onChange={(v) => setExerciseDraft({ ...exerciseDraft, level: v })} style={{ width: '100%' }} options={['Dễ', 'Trung bình', 'Khó'].map((i) => ({ value: i, label: i }))} />
							</Col>
							<Col xs={24} md={12}>
								<div style={{ marginBottom: 6 }}>Calo trung bình/giờ</div>
								<InputNumber min={1} value={exerciseDraft.calories} onChange={(v) => setExerciseDraft({ ...exerciseDraft, calories: v || 0 })} style={{ width: '100%' }} />
							</Col>
							<Col span={24}>
								<div style={{ marginBottom: 6 }}>Mô tả ngắn</div>
								<Input value={exerciseDraft.desc} onChange={(e) => setExerciseDraft({ ...exerciseDraft, desc: e.target.value })} />
							</Col>
							<Col span={24}>
								<div style={{ marginBottom: 6 }}>Hướng dẫn</div>
								<Input.TextArea rows={5} value={exerciseDraft.guide} onChange={(e) => setExerciseDraft({ ...exerciseDraft, guide: e.target.value })} />
							</Col>
						</Row>
					</Card>
				) : (
					<>
						<Space wrap style={{ marginBottom: 16 }}>
							<Input.Search placeholder="Tìm bài tập" onChange={(e) => setExerciseQ(e.target.value)} style={{ width: 200 }} />
							<Select allowClear placeholder="Nhóm cơ" style={{ width: 150 }} onChange={(v) => setMuscle(v || '')} options={['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core', 'Full Body'].map((i) => ({ value: i, label: i }))} />
							<Select allowClear placeholder="Độ khó" style={{ width: 130 }} onChange={(v) => setLevel(v || '')} options={['Dễ', 'Trung bình', 'Khó'].map((i) => ({ value: i, label: i }))} />
							<Button type="primary" onClick={() => openExercise()}>Thêm bài tập</Button>
						</Space>
						<List grid={{ gutter: 16, xs: 1, md: 3 }} dataSource={exerciseRows} renderItem={(item) => (
							<List.Item>
								<Card title={item.name} onClick={() => setExerciseView(item)} actions={[<a onClick={(e) => { e.stopPropagation(); openExercise(item); }}>Sửa</a>, <Popconfirm title="Xóa bài tập này?" onConfirm={(e) => { e?.stopPropagation(); setExercises(exercises.filter((i) => i.id !== item.id)); }}><a onClick={(e) => e.stopPropagation()}>Xóa</a></Popconfirm>]}>
									<p>{item.desc}</p><Tag>{item.group}</Tag><Tag color={item.level === 'Khó' ? 'red' : item.level === 'Trung bình' ? 'gold' : 'green'}>{item.level}</Tag><p>{item.calories} calo/giờ</p>
								</Card>
							</List.Item>
						)} />
					</>
				)}
			</Tabs.TabPane>
			<Modal visible={!!exerciseView} title={exerciseView?.name} footer={null} onCancel={() => setExerciseView(null)}>
				<p><b>Nhóm cơ:</b> {exerciseView?.group}</p>
				<p><b>Độ khó:</b> {exerciseView?.level}</p>
				<p><b>Calo:</b> {exerciseView?.calories} calo/giờ</p>
				<p><b>Hướng dẫn:</b> {exerciseView?.guide}</p>
			</Modal>
		</Tabs>
	);
};

export default TheDucSucKhoe;
