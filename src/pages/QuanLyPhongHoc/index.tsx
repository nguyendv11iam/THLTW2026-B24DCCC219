import { Button, Input, InputNumber, Modal, Popconfirm, Select, Space, Table, Tag, message } from 'antd';
import { useState } from 'react';

type Room = {
	id: number;
	code: string;
	name: string;
	seats: number;
	type: string;
	manager: string;
};

const TYPES = ['Lý thuyết', 'Thực hành', 'Hội trường'];
const MANAGERS = ['Nguyễn Văn An', 'Trần Thu Hà', 'Lê Minh Đức', 'Phạm Ngọc Lan'];
const EMPTY_ROOM: Room = { id: 0, code: '', name: '', seats: 30, type: TYPES[0], manager: MANAGERS[0] };

const QuanLyPhongHoc = () => {
	const [rooms, setRooms] = useState<Room[]>([
		{ id: 1, code: 'A101', name: 'Phòng A101', seats: 45, type: 'Lý thuyết', manager: 'Nguyễn Văn An' },
		{ id: 2, code: 'B202', name: 'Phòng máy B202', seats: 28, type: 'Thực hành', manager: 'Trần Thu Hà' },
		{ id: 3, code: 'C301', name: 'Hội trường C301', seats: 120, type: 'Hội trường', manager: 'Lê Minh Đức' },
		{ id: 4, code: 'D104', name: 'Phòng D104', seats: 35, type: 'Lý thuyết', manager: 'Phạm Ngọc Lan' },
		{ id: 5, code: 'LAB01', name: 'Phòng LAB01', seats: 25, type: 'Thực hành', manager: 'Trần Thu Hà' },
	]);
	const [keyword, setKeyword] = useState('');
	const [typeFilter, setTypeFilter] = useState('');
	const [managerFilter, setManagerFilter] = useState('');
	const [open, setOpen] = useState(false);
	const [form, setForm] = useState<Room>(EMPTY_ROOM);

	const data = rooms.filter((room) => {
		const key = keyword.trim().toLowerCase();
		const matchKey = !key || room.code.toLowerCase().includes(key) || room.name.toLowerCase().includes(key);
		const matchType = !typeFilter || room.type === typeFilter;
		const matchManager = !managerFilter || room.manager === managerFilter;
		return matchKey && matchType && matchManager;
	});

	const openModal = (room?: Room) => {
		setForm(room ? { ...room } : { ...EMPTY_ROOM });
		setOpen(true);
	};

	const saveRoom = () => {
		const code = form.code.trim();
		const name = form.name.trim();
		if (!code || !name || !form.type || !form.manager) {
			message.warning('Vui lòng nhập đầy đủ thông tin');
			return;
		}
		if (code.length > 10) {
			message.warning('Mã phòng tối đa 10 ký tự');
			return;
		}
		if (name.length > 50) {
			message.warning('Tên phòng tối đa 50 ký tự');
			return;
		}
		if (form.seats < 10 || form.seats > 200) {
			message.warning('Số chỗ ngồi từ 10 đến 200');
			return;
		}
		if (rooms.some((room) => room.code.toLowerCase() === code.toLowerCase() && room.id !== form.id)) {
			message.warning('Mã phòng đã tồn tại');
			return;
		}
		if (rooms.some((room) => room.name.toLowerCase() === name.toLowerCase() && room.id !== form.id)) {
			message.warning('Tên phòng đã tồn tại');
			return;
		}
		const next = { ...form, id: form.id || Date.now(), code, name };
		setRooms(form.id ? rooms.map((room) => (room.id === form.id ? next : room)) : [next, ...rooms]);
		setOpen(false);
		message.success(form.id ? 'Cập nhật phòng học thành công' : 'Thêm phòng học thành công');
	};

	const removeRoom = (room: Room) => {
		if (room.seats >= 30) {
			message.warning('Chỉ được xóa phòng dưới 30 chỗ ngồi');
			return;
		}
		setRooms(rooms.filter((item) => item.id !== room.id));
		message.success('Xóa phòng học thành công');
	};

	return (
		<div>
			<Space wrap style={{ marginBottom: 16 }}>
				<Input
					placeholder="Tìm theo mã phòng, tên phòng"
					value={keyword}
					onChange={(e) => setKeyword(e.target.value)}
					style={{ width: 240 }}
				/>
				<Select
					allowClear
					placeholder="Lọc loại phòng"
					value={typeFilter || undefined}
					onChange={(value) => setTypeFilter(value || '')}
					style={{ width: 160 }}
					options={TYPES.map((item) => ({ value: item, label: item }))}
				/>
				<Select
					allowClear
					placeholder="Lọc người phụ trách"
					value={managerFilter || undefined}
					onChange={(value) => setManagerFilter(value || '')}
					style={{ width: 180 }}
					options={MANAGERS.map((item) => ({ value: item, label: item }))}
				/>
				<Button type="primary" onClick={() => openModal()}>
					Thêm phòng học
				</Button>
			</Space>

			<Table
				rowKey="id"
				dataSource={data}
				pagination={{ pageSize: 5 }}
				columns={[
					{ title: 'Mã phòng', dataIndex: 'code' },
					{ title: 'Tên phòng', dataIndex: 'name' },
					{ title: 'Số chỗ', dataIndex: 'seats', sorter: (a, b) => a.seats - b.seats },
					{
						title: 'Loại phòng',
						dataIndex: 'type',
						render: (value) => <Tag color={value === 'Hội trường' ? 'purple' : value === 'Thực hành' ? 'blue' : 'green'}>{value}</Tag>,
					},
					{ title: 'Người phụ trách', dataIndex: 'manager' },
					{
						title: 'Thao tác',
						render: (_, room) => (
							<Space>
								<a onClick={() => openModal(room)}>Sửa</a>
								{room.seats < 30 ? (
									<Popconfirm title="Bạn có chắc muốn xóa phòng này?" onConfirm={() => removeRoom(room)}>
										<a>Xóa</a>
									</Popconfirm>
								) : (
									<a onClick={() => message.warning('Chỉ được xóa phòng dưới 30 chỗ ngồi')}>Xóa</a>
								)}
							</Space>
						),
					},
				]}
			/>

			<Modal
				visible={open}
				title={form.id ? 'Chỉnh sửa phòng học' : 'Thêm phòng học'}
				onOk={saveRoom}
				onCancel={() => setOpen(false)}
				destroyOnClose
			>
				<Space direction="vertical" style={{ width: '100%' }}>
					<Input
						placeholder="Mã phòng"
						value={form.code}
						maxLength={10}
						onChange={(e) => setForm({ ...form, code: e.target.value })}
					/>
					<Input
						placeholder="Tên phòng"
						value={form.name}
						maxLength={50}
						onChange={(e) => setForm({ ...form, name: e.target.value })}
					/>
					<Select value={form.manager} onChange={(value) => setForm({ ...form, manager: value })} options={MANAGERS.map((item) => ({ value: item, label: item }))} />
					<InputNumber
						min={10}
						max={200}
						style={{ width: '100%' }}
						value={form.seats}
						onChange={(value) => setForm({ ...form, seats: Number(value) || 10 })}
					/>
					<Select value={form.type} onChange={(value) => setForm({ ...form, type: value })} options={TYPES.map((item) => ({ value: item, label: item }))} />
				</Space>
			</Modal>
		</div>
	);
};

export default QuanLyPhongHoc;
